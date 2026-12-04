# Task: set up, test and fix colibri + Claude Code on this PC

You are Claude Code running on the user's Windows PC. Do every step in this file yourself. Run the commands, read the output, and fix problems. Only stop to ask the user where this file says **ASK**.

At the end, write a short report (see "Final report").

---

## 1. Facts about this PC

| Item | Value |
|---|---|
| OS | Windows 11, PowerShell |
| User home | `C:\Users\mvall` |
| colibri folder (source + launcher) | `C:\Users\mvall\OneDrive\Desktop\colibri-main` |
| colibri launcher | `START-HERE.bat` in that folder |
| colibri runtime (the built engine) | `C:\Users\mvall\AppData\Local\colibri\runtime\colibri-v2.2.0` |
| Model files | `C:\Users\mvall\colibri-models\qwen36-35b` |
| Model name the API expects | `qwen3.6-colibri` |
| API (Anthropic format) | `http://127.0.0.1:8000` (endpoint `/v1/messages`) |
| API (OpenAI format) | `http://127.0.0.1:8000/v1` |
| Health check | `http://127.0.0.1:8000/health` |
| Browser chat | `http://127.0.0.1:8790/` |
| Hardware | Core Ultra 9 275HX, 32 GB RAM, RTX 5070 Laptop GPU (8 GB VRAM), NVMe |

Known history:

- `START-HERE.bat --model qwen36-35b --backend cuda` works. With no options, `START-HERE.bat` starts the saved setup.
- `c\coli.cmd serve ...` from the `colibri-main` folder fails with `qwen36 engine is not built`. Do not use it to start the server. Use `START-HERE.bat`.
- A direct API test to `/v1/messages` with model `qwen3.6-colibri` returned a reply ("Hi! How can I help you today?").
- Claude Code's full prompt is about 45,000 tokens. The first request takes many minutes on this laptop. Earlier attempts timed out or got `429` (busy) errors.
- RAM use was at 90% during one attempt. That made colibri very slow.
- An earlier session made these files: `C:\Users\mvall\claude_router.py` (a router on port 8787), `C:\Users\mvall\claude_mix.ps1` and a `claude-local` command. Their purpose is not certain. **Do not delete or change them.** Read them only if step 6 tells you to.

## 2. Rules

1. Do not delete files. Do not change files outside `C:\Users\mvall\claude_colibri.ps1` and the PowerShell profile (`$PROFILE`), except where a step says so.
2. Do not stop processes you did not start, except colibri itself.
3. Do not change the execution policy, uninstall anything or install anything without **ASK**.
4. Do not change `~\.claude\settings.json`. If it causes a problem, report it and **ASK**.
5. Your own session must keep using Claude. Never set `ANTHROPIC_*` variables in your own shell. Set them only inside the child process you start for a test.
6. If your shell is bash, run each PowerShell command with `powershell -NoProfile -Command "..."`, or save it to a `.ps1` file in `C:\Users\mvall\colibri-test\` and run it with `powershell -NoProfile -ExecutionPolicy Bypass -File <file>`.
7. Your commands time out after about 10 minutes. For anything slower, start it in the background, send its output to a log file, and check the log every 1 to 2 minutes.

## 3. Check the PC

1. Make the work folder: `New-Item -ItemType Directory -Force C:\Users\mvall\colibri-test`.
2. Check free RAM:
   ```powershell
   $os = Get-CimInstance Win32_OperatingSystem; "{0:N1} GB free of {1:N1} GB" -f ($os.FreePhysicalMemory/1MB), ($os.TotalVisibleMemorySize/1MB)
   ```
   If less than 14 GB is free, list the 10 largest processes by memory (`Get-Process | Sort-Object WS -Descending | Select-Object -First 10 Name, @{n='GB';e={[math]::Round($_.WS/1GB,1)}}`). **ASK** the user to close the ones they don't need. Do not close them yourself.
3. Check that `claude` is on the PATH: `Get-Command claude`.
4. Check that the colibri folder and the model folder exist.

## 4. Start colibri and check that Qwen replies

1. Check whether colibri is already running:
   ```powershell
   try { Invoke-RestMethod http://127.0.0.1:8000/health -TimeoutSec 3; "UP" } catch { "DOWN" }
   ```
2. If it is DOWN, start it in its own window and wait until it is UP (check every 5 seconds, wait up to 5 minutes):
   ```powershell
   Start-Process -FilePath "C:\Users\mvall\OneDrive\Desktop\colibri-main\START-HERE.bat" -WorkingDirectory "C:\Users\mvall\OneDrive\Desktop\colibri-main"
   ```
3. Get the model names and confirm `qwen3.6-colibri` is in the list:
   ```powershell
   (Invoke-RestMethod http://127.0.0.1:8000/v1/models).data.id
   ```
   If the name is different, use the new name in every later step and in the launcher.
4. **Test A: direct API.** Send a small message:
   ```powershell
   Invoke-RestMethod -Uri http://127.0.0.1:8000/v1/messages -Method Post -ContentType 'application/json' -TimeoutSec 300 -Headers @{'x-api-key'='local';'anthropic-version'='2023-06-01'} -Body '{"model":"qwen3.6-colibri","max_tokens":50,"messages":[{"role":"user","content":"Say hi"}]}'
   ```
   **Pass:** the reply has `content` with text. If it fails, go to step 6.

## 5. Install the launcher and test Claude Code with Qwen

1. Write this file to `C:\Users\mvall\claude_colibri.ps1` (UTF-8). If it already exists, replace it.
   ```powershell
   function claude-colibri {
       $colibriDir = "$HOME\OneDrive\Desktop\colibri-main"
       function Test-Colibri {
           try { Invoke-RestMethod http://127.0.0.1:8000/health -TimeoutSec 2 | Out-Null; return $true } catch { return $false }
       }
       if (-not (Test-Colibri)) {
           Write-Host "Starting colibri in a new window..."
           Start-Process -FilePath "$colibriDir\START-HERE.bat" -WorkingDirectory $colibriDir
           $waited = 0
           while (-not (Test-Colibri)) {
               Start-Sleep -Seconds 3
               $waited += 3
               if ($waited -ge 300) { Write-Host "colibri did not start in 5 minutes. Check its window."; return }
           }
       }
       Write-Host "colibri is ready. Starting Claude Code with the local model..."
       $names = 'ANTHROPIC_BASE_URL','ANTHROPIC_AUTH_TOKEN','API_TIMEOUT_MS','ANTHROPIC_MODEL','ANTHROPIC_DEFAULT_HAIKU_MODEL'
       $saved = @{}
       foreach ($n in $names) { $saved[$n] = [Environment]::GetEnvironmentVariable($n, 'Process') }
       $env:ANTHROPIC_BASE_URL = 'http://127.0.0.1:8000'
       $env:ANTHROPIC_AUTH_TOKEN = 'local'
       $env:API_TIMEOUT_MS = '3600000'
       $env:ANTHROPIC_MODEL = 'qwen3.6-colibri'
       $env:ANTHROPIC_DEFAULT_HAIKU_MODEL = 'qwen3.6-colibri'
       try { claude --strict-mcp-config --tools "Read,Edit,Write,Bash,Grep,Glob" @args }
       finally { foreach ($n in $names) { [Environment]::SetEnvironmentVariable($n, $saved[$n], 'Process') } }
   }
   ```
2. Add one line to the PowerShell profile, only if it is not there yet:
   ```powershell
   if (!(Test-Path $PROFILE)) { New-Item -ItemType File -Path $PROFILE -Force | Out-Null }
   if (-not (Select-String -Path $PROFILE -SimpleMatch 'claude_colibri.ps1' -Quiet)) { Add-Content -Path $PROFILE -Value '. "$HOME\claude_colibri.ps1"' }
   ```
3. Check that the profile loads without errors in a new PowerShell process:
   ```powershell
   powershell -Command "Get-Command claude-colibri"
   ```
   If it fails with `running scripts is disabled`, **ASK** the user for permission to run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`. If the profile shows other errors, report them. They may come from the older `claude-local` setup.
4. **Test B: Claude Code talks to Qwen.** Save this as `C:\Users\mvall\colibri-test\test-b.ps1`:
   ```powershell
   $env:ANTHROPIC_BASE_URL = 'http://127.0.0.1:8000'
   $env:ANTHROPIC_AUTH_TOKEN = 'local'
   $env:API_TIMEOUT_MS = '3600000'
   $env:ANTHROPIC_MODEL = 'qwen3.6-colibri'
   $env:ANTHROPIC_DEFAULT_HAIKU_MODEL = 'qwen3.6-colibri'
   Remove-Item Env:ANTHROPIC_API_KEY -ErrorAction SilentlyContinue
   $start = Get-Date
   claude -p "Reply with exactly: QWEN_OK" --strict-mcp-config --tools "Read" 2>&1 | Out-File C:\Users\mvall\colibri-test\test-b.log -Encoding UTF8
   "EXIT=$LASTEXITCODE SECONDS=$([int]((Get-Date)-$start).TotalSeconds)" | Out-File C:\Users\mvall\colibri-test\test-b.log -Append -Encoding UTF8
   ```
   Start it in the background, so it does not hit your command timeout:
   ```powershell
   Start-Process powershell -ArgumentList '-NoProfile','-ExecutionPolicy','Bypass','-File','C:\Users\mvall\colibri-test\test-b.ps1' -WindowStyle Minimized
   ```
5. Check `test-b.log` every 1 to 2 minutes, for up to 30 minutes. The first request reads the full prompt, so it is slow.
   - Also look at CPU and RAM while you wait: `Get-Counter '\Processor(_Total)\% Processor Time'` and the free-RAM command from step 3. CPU near 0% for more than 3 minutes, with no `EXIT=` line in the log, means it is stuck.
   - **Pass:** the log has text from the model and an `EXIT=0` line. The text does not have to be exactly `QWEN_OK`. Any reply from the model is a pass.
6. **Test C: second request is faster.** Run test B again. Record the seconds. The prompt cache should make it faster than the first run.

If test B fails or gets stuck, go to step 6 below.

## 6. Troubleshooting

Work through the problem that matches. After each fix, run the test that failed again. Get colibri's recent log with `c\coli.cmd logs -n 80` from the colibri folder. If that fails, ask the user to paste the last 40 lines from the colibri window.

| What you see | Likely cause | What to do |
|---|---|---|
| `/health` gives no answer | colibri is not running, or it is still loading | Run step 4.2. If `START-HERE.bat` stops with an error, read the message. `running START-HERE.bat again continues where it stopped`. |
| `qwen36 engine is not built` | Started with `coli.cmd serve` from the source folder | Start with `START-HERE.bat` instead. |
| `404 ... model ... does not exist` | Wrong model name | Use the name from `/v1/models`. Update the launcher and test script. |
| `429` | colibri runs one conversation at a time, and Claude Code sent two requests at once | Stop colibri (close its window). From the colibri folder, start it with: `c\coli.cmd web --model "C:\Users\mvall\colibri-models\qwen36-35b" --host 127.0.0.1 --port 8000 --gpu auto --auto-tier --kv-slots 2`. If that says the engine is not built, report it and **ASK**. Each extra slot uses about 2.7 GB more RAM. |
| Timeout, or no reply after 30 minutes | Prompt too big, or RAM nearly full | Check free RAM (step 3). Look for `prompt NNNNN` in colibri's log to see the prompt size. Confirm `--strict-mcp-config` and `--tools` were used. If RAM is above 85% used, **ASK** the user to close programs. |
| CPU near 0%, no progress | Stuck engine, or Windows swapping memory to disk | Stop the test process. Close the colibri window. Start colibri again (step 4.2). Run test A, then test B. |
| No `POST /v1/messages` line in colibri's log during test B | Claude Code is not sending to colibri | Check `~\.claude\settings.json` for an `env` block that sets `ANTHROPIC_BASE_URL` or `ANTHROPIC_MODEL`. Check `$PROFILE`, `claude_mix.ps1` and `claude-local` for anything that changes these variables or points to port 8787. Report what you find and **ASK** before you change anything. |
| `400` from colibri | A request option colibri does not support | Get the error body from the test log or colibri's log and report it. One `400` at Claude Code start-up was seen before and did not block anything. |
| `401` / auth errors | Claude Code used a real Anthropic key against colibri, or the reverse | Confirm `ANTHROPIC_AUTH_TOKEN=local` and that `ANTHROPIC_API_KEY` is removed in the test process. |
| CUDA errors in the colibri window | GPU driver problem | Report the exact error. As a test, start colibri with `START-HERE.bat --model qwen36-35b --backend vulkan`. |

If none of these match, search colibri's README and `docs\` folder (in `C:\Users\mvall\OneDrive\Desktop\colibri-main`) for the error text. Report what you tried.

## 7. Final report

Write the report in short, plain sentences. Include:

1. Free RAM at start, and at the end.
2. Test A: pass or fail, and the reply text.
3. Test B: pass or fail, the reply text and the seconds it took.
4. Test C: the seconds it took.
5. Each problem you found, its cause and what you did.
6. Anything you need the user to do or decide.
7. How the user starts it from now on: open PowerShell and type `claude-colibri`. Exit Claude Code to go back to normal Claude in the same window.
