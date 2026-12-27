#!/usr/bin/env python3
"""Watches Firefox from outside and writes down what it was doing when it froze. Linux only; nothing is sent anywhere.

    python3 tools/freeze-log.py              watch until Ctrl+C
    python3 tools/freeze-log.py --profile    also have Firefox record itself during a freeze, saved to its downloads folder

Saving a profile makes Firefox pause for a few seconds by itself; the log marks those pauses. Only stops of a second or
more are profiled. A profile holds the addresses of open tabs, so look at who you give it to. The log holds none, and nothing you typed.
For the clicks inside the page, open the wheel with #log at the end of its address; see src/log.js.
"""
import argparse, collections, datetime, os, shutil, signal, subprocess, threading, time
from pathlib import Path

ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
ap.add_argument("--profile", action="store_true", help="record inside Firefox when a freeze begins (at most 3 times)")
ap.add_argument("--pid", type=int, help="watch this Firefox, not the first one found")
ap.add_argument("--out", type=Path, default=Path(__file__).resolve().parent.parent / "freeze-logs")
args = ap.parse_args()

EVERY, LEAST, LONG, TICK = .1, .4, 1, os.sysconf("SC_CLK_TCK")
DRAWING = ("Renderer", "Compositor", "CanvasRenderer")
clock = lambda t=None: datetime.datetime.fromtimestamp(t or time.time()).strftime("%H:%M:%S.%f")[:-3]
def text(path):
    try: return Path(path).read_text(errors="replace")
    except OSError: return ""

def stat(path):                                          # name, state, processor ticks, parent
    s = text(f"{path}/stat")
    if not s: return None
    rest = s[s.rindex(")") + 2:].split()
    return s[s.index("(") + 1:s.rindex(")")], rest[0], int(rest[11]) + int(rest[12]), int(rest[1])

def find(name):
    found = []
    for p in Path("/proc").iterdir():
        if p.name.isdigit() and text(p / "comm").strip() == name:
            cmd = text(p / "cmdline").split("\0")
            if "-contentproc" not in cmd and os.access(p / "environ", os.R_OK): found.append(int(p.name))
    return min(found, default=None)

def thread(pid, tid):
    s = stat(f"/proc/{pid}/task/{tid}")
    if not s: return None
    woke = next((int(l.split()[1]) for l in text(f"/proc/{pid}/task/{tid}/status").splitlines() if l.startswith("voluntary")), 0)
    return {"name": s[0], "state": s[1], "cpu": s[2], "woke": woke, "in": text(f"/proc/{pid}/task/{tid}/wchan") or "0"}

gpu = "none"
def watch_gpu():
    global gpu
    if not shutil.which("nvidia-smi"): return
    q = "utilization.gpu,memory.used,clocks.sm,pstate,temperature.gpu"
    p = subprocess.Popen(["nvidia-smi", "--query-gpu=" + q, "--format=csv,noheader", "-lms", "1000"], stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True)
    for line in p.stdout: gpu = line.strip()
threading.Thread(target=watch_gpu, daemon=True).start()

args.out.mkdir(parents=True, exist_ok=True)
file = args.out / f"firefox-{datetime.datetime.now():%Y-%m-%d-%H%M%S}.log"
out = file.open("w", buffering=1)
def say(line, aloud=False):
    out.write(line + "\n")
    if aloud: print(line, flush=True)

def stuck(now, was, main):
    """Whether a thread got nowhere in this moment: busy throughout, held by the kernel, or waiting for something other than events."""
    if now["cpu"] - was["cpu"] >= .85 * EVERY * TICK: return "busy"
    if now["state"] in "DT": return "held:" + now["in"]
    if main and now["woke"] - was["woke"] <= 1 and now["state"] == "S" and "poll" not in now["in"] and now["in"] != "0": return "waiting:" + now["in"]
    return None

quiet = 0                                                # until when pauses come from the profile itself
def profile(pid):
    global quiet
    caught = next((int(l.split()[1], 16) for l in text(f"/proc/{pid}/status").splitlines() if l.startswith("SigCgt")), 0)
    if not all(caught >> (s - 1) & 1 for s in (signal.SIGUSR1, signal.SIGUSR2)):   # unhandled, these would close Firefox
        return say("  this Firefox cannot be asked for a profile", True)
    quiet = time.time() + 30
    os.kill(pid, signal.SIGUSR1); say(f"  {clock()} Firefox is recording itself", True)
    def finish():
        global quiet
        time.sleep(8); quiet = time.time() + 15
        try: os.kill(pid, signal.SIGUSR2); say(f"  {clock()} the profile goes to Firefox's downloads folder", True)
        except ProcessLookupError: pass
    threading.Thread(target=finish).start()

def watch(pid):
    say(f"{clock()} watching Firefox, process {pid}", True)
    age = float(text("/proc/uptime").split()[0]) - int((text(f"/proc/{pid}/stat").rsplit(")", 1)[-1].split() or [0] * 20)[19]) / TICK
    while age < 10 and Path(f"/proc/{pid}").exists(): time.sleep(.5); age += .5   # starting up is always busy
    shell = find("Hyprland") or find("kwin_wayland") or find("gnome-shell")
    recent, before, since, last, profiled = collections.deque(maxlen=50), {}, {}, time.time(), 0
    second, base, tabs = time.time(), {}, {}
    while Path(f"/proc/{pid}").exists():
        time.sleep(EVERY); t = time.time(); late = t - last - EVERY; last = t
        now = {}
        for tid in os.listdir(f"/proc/{pid}/task") if Path(f"/proc/{pid}/task").exists() else []:
            name = text(f"/proc/{pid}/task/{tid}/comm").strip()
            if int(tid) == pid or name in DRAWING:
                x = thread(pid, tid)
                if x: now["main" if int(tid) == pid else name] = x
        if shell and (x := thread(shell, shell)): now["desktop"] = x
        if late > .3: say(f"{clock(t)} THE WHOLE COMPUTER PAUSED: this logger itself was held up for {late:.1f} s", True)
        row = []
        for k, x in now.items():
            if k not in before: continue
            was = before[k]; why = stuck(x, was, k in ("main", "desktop"))
            row.append(f"{k} {x['cpu'] - was['cpu']}cpu {x['woke'] - was['woke']}woke {x['state']} {x['in']}")
            if why:
                since.setdefault(k, [t - EVERY, collections.Counter(), False, False])[1][why] += 1
                if not since[k][2] and t - since[k][0] >= LEAST:
                    since[k][2] = True
                    say(f"{clock(t)} {'PAUSE, probably from saving the profile' if t < quiet else 'FREEZE'}: {k} got stuck at {clock(since[k][0])} ({why}). GPU {gpu}", True)
                    say("  the 5 seconds before:"); [say("    " + r) for r in recent]
                if args.profile and k != "desktop" and t > quiet and profiled < 3 and not since[k][3] and t - since[k][0] >= LONG:
                    since[k][3] = True; profiled += 1; profile(pid)
            elif k in since:
                start, whys, told, _ = since.pop(k)
                if told:
                    say(f"{clock(t)} OVER: {k} was stuck for {t - start:.1f} s ({', '.join(f'{w} x{n}' for w, n in whys.most_common(4))})", True)
                    try: log = subprocess.run(["journalctl", "-k", "--no-pager", "-q", "--since", f"@{int(start) - 5}"], capture_output=True, text=True, timeout=5).stdout
                    except (OSError, subprocess.TimeoutExpired): log = ""
                    say("  kernel messages: " + (log.strip()[-3000:] or "none")); last = time.time()
        line = f"{clock(t)} " + " | ".join(row); recent.append(line)
        if since: say("    " + line)
        before = now
        if t - second >= 1:                              # one line a second: percent of a core, and times woken
            parts = []
            for k, x in now.items():
                b = base.get(k, x); parts.append(f"{k} {(x['cpu'] - b['cpu']) / TICK / (t - second):.0%}/{(x['woke'] - b['woke']) / (t - second):.0f}")
            every = {int(p.name): s for p in Path("/proc").iterdir() if p.name.isdigit() and (s := stat(p))}
            def ours(x):                                 # tabs may be started by a helper process, not by Firefox itself
                while x in every and x != pid: x = every[x][3]
                return x == pid
            seen = {k: s[2] for k, s in every.items() if k != pid and ours(k)}
            top = sorted(((v - tabs.get(k, v), k) for k, v in seen.items()), reverse=True)[:2]
            parts.append("tabs " + ",".join(f"{v / TICK / (t - second):.0%}" for v, _ in top))
            parts.append("pressure " + ",".join(text(f"/proc/pressure/{k}").split("avg10=")[-1].split()[0] if text(f"/proc/pressure/{k}") else "?" for k in ("cpu", "io", "memory")))
            rss = next((int(l.split()[1]) // 1024 for l in text(f"/proc/{pid}/status").splitlines() if l.startswith("VmRSS")), 0)
            say(f"{clock(t)} . " + " ".join(parts) + f" memory {rss}MB gpu {gpu}")
            second, base, tabs = t, now, seen
    say(f"{clock()} Firefox closed", True)

say(f"Firefox log, {datetime.datetime.now():%Y-%m-%d}, {os.uname().release}, {os.environ.get('XDG_CURRENT_DESKTOP', '?')} {os.environ.get('XDG_SESSION_TYPE', '?')}")
print(f"Writing to {file}\nKeep this open while you use the wheel. Press Ctrl+C to stop.")
try:
    waiting = False
    while True:
        pid = args.pid or find("firefox")
        if pid and Path(f"/proc/{pid}").exists(): waiting = False; watch(pid)
        elif args.pid: break
        elif not waiting: waiting = True; print("Waiting for Firefox to start.", flush=True)
        time.sleep(1)
except KeyboardInterrupt:
    print(f"\nSaved to {file}")
