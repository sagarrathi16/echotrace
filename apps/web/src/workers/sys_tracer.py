"""EchoTrace Pyodide tracer bootstrap.

Runs once inside the Pyodide Worker. It (1) pre-imports everything the tracer
and Pyodide internals need, (2) poisons network / DOM bridge modules, and
(3) exposes `run_user_code(source, max_steps, timeout_ms)` which executes user
code under `sys.settrace` and returns a JSON string of trace events.
"""
import builtins
import json
import sys
import time
import traceback  # noqa: F401  (pre-import before poisoning)

import pyodide.code  # noqa: F401  (pre-import before poisoning)
import pyodide.ffi  # noqa: F401  (pre-import before poisoning)

USER_FILENAME = "<echotrace-user>"
USER_MODULE_NAME = "__echotrace_user__"
BLOCKED_ROOTS = ("urllib", "http", "socket", "js", "pyodide_js")


class EchoTraceLimitError(BaseException):
    """Terminal halt. Derives from BaseException so `except Exception` cannot swallow it."""

    def __init__(self, reason, message):
        super().__init__(message)
        self.reason = reason
        self.message = message


_original_import = builtins.__import__
_guard = {"active": False}


def _guarded_import(name, globals=None, locals=None, fromlist=(), level=0):
    if _guard["active"] and level == 0:
        root = name.split(".")[0]
        caller = globals.get("__name__") if isinstance(globals, dict) else None
        if root in BLOCKED_ROOTS and (caller is None or caller == USER_MODULE_NAME):
            raise ImportError("import of '%s' is blocked in the EchoTrace sandbox" % root)
    return _original_import(name, globals, locals, fromlist, level)


BLOCKED_MODULES = ("urllib", "urllib.request", "http", "socket", "js", "pyodide_js")


def _install_blocks():
    builtins.__import__ = _guarded_import
    for name in BLOCKED_MODULES:
        sys.modules[name] = None
    for root in BLOCKED_ROOTS:
        sys.modules[root] = None
    for loaded in list(sys.modules):
        if loaded.split(".")[0] in BLOCKED_ROOTS:
            sys.modules[loaded] = None


_install_blocks()


def run_user_code(source, max_steps, timeout_ms):
    max_steps = int(max_steps)
    deadline = time.perf_counter() + float(timeout_ms) / 1000.0
    events = []
    steps = 0
    depth = 0
    last_line = {}
    last_exception = None
    limit_recorded = False
    last_pos = ['<module>', 1]
    error = None

    def add(kind, name, line, event_depth, detail=None):
        events.append([kind, name, int(line) if line else 1, max(1, event_depth), detail])

    def halt(reason, message, name, line):
        nonlocal limit_recorded
        if not limit_recorded:
            limit_recorded = True
            add("limit", name, line, depth, message)
        raise EchoTraceLimitError(reason, message)

    def guard(name, line):
        nonlocal steps
        steps += 1
        if steps > max_steps:
            halt("maxSteps", "TraceLimitExceeded: maxSteps %d reached" % max_steps, name, line)
        if time.perf_counter() > deadline:
            halt("timeoutMs", "TraceLimitExceeded: timeoutMs %d reached" % int(timeout_ms), name, line)

    def local_trace(frame, event, arg):
        nonlocal depth, last_exception, limit_recorded
        name = frame.f_code.co_name
        last_pos[0] = name
        last_pos[1] = frame.f_lineno
        if event == "line":
            guard(name, frame.f_lineno)
            key = id(frame)
            line = frame.f_lineno
            previous = last_line.get(key)
            if previous is not None and line <= previous:
                add("loopTick", name, line, depth)
            last_line[key] = line
        elif event == "return":
            add("exit", name, frame.f_lineno, depth)
            depth -= 1
            last_line.pop(id(frame), None)
        elif event == "exception":
            _exc_type, exc_value, _tb = arg
            if isinstance(exc_value, RecursionError):
                if not limit_recorded:
                    limit_recorded = True
                    add("limit", name, frame.f_lineno, depth, "TraceLimitExceeded: recursion depth limit reached")
            elif not isinstance(exc_value, EchoTraceLimitError) and exc_value is not last_exception:
                last_exception = exc_value
                add("throw", name, frame.f_lineno, depth, "%s: %s" % (type(exc_value).__name__, exc_value))
        return local_trace

    def global_trace(frame, event, arg):
        nonlocal depth
        if frame.f_code.co_filename != USER_FILENAME:
            return None
        last_pos[0] = frame.f_code.co_name
        last_pos[1] = frame.f_lineno
        guard(frame.f_code.co_name, frame.f_lineno)
        depth += 1
        add("enter", frame.f_code.co_name, frame.f_lineno, depth)
        last_line[id(frame)] = frame.f_lineno
        return local_trace

    namespace = {"__name__": USER_MODULE_NAME, "__builtins__": builtins}
    try:
        code = compile(source, USER_FILENAME, "exec")
    except SyntaxError as exc:
        return json.dumps(
            {"events": [], "steps": 0, "error": "SyntaxError: %s (line %s)" % (exc.msg, exc.lineno)}
        )

    _guard["active"] = True
    sys.settrace(global_trace)
    try:
        exec(code, namespace)
    except EchoTraceLimitError:
        pass
    except RecursionError:
        # CPython raised it while calling into the tracer, which disables tracing before any
        # 'exception' event is delivered, so the terminal limit frame is recorded here.
        if not limit_recorded:
            limit_recorded = True
            add("limit", last_pos[0], last_pos[1], depth, "TraceLimitExceeded: recursion depth limit reached")
    except BaseException as exc:  # noqa: BLE001 - report any user failure
        error = "%s: %s" % (type(exc).__name__, exc)
    finally:
        sys.settrace(None)
        _guard["active"] = False
    return json.dumps({"events": events, "steps": steps, "error": error})
