use std::net::{SocketAddr, TcpStream};
use std::path::{Path, PathBuf};
use std::process::{Child, Command};
use std::sync::Mutex;
use std::time::Duration;
use tauri::{AppHandle, Manager, State};

#[cfg(windows)]
use std::os::windows::process::CommandExt;

#[derive(Default)]
pub struct BackendState {
    pub child: Option<Child>,
    pub managed: bool,
}

#[derive(serde::Serialize, serde::Deserialize, Clone, Debug)]
pub struct BackendStatus {
    pub online: bool,
    pub managed: bool,
    pub port: u16,
    pub message: String,
}

fn check_port(port: u16) -> bool {
    if let Ok(addr) = format!("127.0.0.1:{}", port).parse::<SocketAddr>() {
        TcpStream::connect_timeout(&addr, Duration::from_millis(400)).is_ok()
    } else {
        false
    }
}

fn locate_backend_jar(app_handle: &AppHandle) -> Option<PathBuf> {
    // 1. Check Tauri resource directory
    if let Ok(resource_dir) = app_handle.path().resource_dir() {
        let bundled_jar = resource_dir.join("lifeos-backend-0.1.0.jar");
        if bundled_jar.exists() {
            return Some(bundled_jar);
        }
    }

    // 2. Check alongside current executable
    if let Ok(current_exe) = std::env::current_exe() {
        if let Some(exe_dir) = current_exe.parent() {
            let next_to_exe = exe_dir.join("lifeos-backend-0.1.0.jar");
            if next_to_exe.exists() {
                return Some(next_to_exe);
            }
        }
    }

    // 3. Check development relative path from src-tauri
    let dev_candidates = [
        "../../backend/target/lifeos-backend-0.1.0.jar",
        "../backend/target/lifeos-backend-0.1.0.jar",
        "backend/target/lifeos-backend-0.1.0.jar",
        "target/lifeos-backend-0.1.0.jar",
    ];

    for candidate in dev_candidates {
        let p = Path::new(candidate);
        if p.exists() {
            if let Ok(canonical) = p.canonicalize() {
                return Some(canonical);
            }
            return Some(p.to_path_buf());
        }
    }

    None
}

fn start_backend_process(app_handle: &AppHandle, state: &Mutex<BackendState>) -> Result<String, String> {
    let mut lock = state.lock().map_err(|e| e.to_string())?;

    if check_port(8080) {
        return Ok("Backend is already running on port 8080".into());
    }

    if lock.child.is_some() {
        return Ok("Backend process was already spawned".into());
    }

    let jar_path = locate_backend_jar(app_handle)
        .ok_or_else(|| "Could not locate lifeos-backend-0.1.0.jar".to_string())?;

    log::info!("Starting backend jar at: {:?}", jar_path);

    let mut cmd = Command::new("java");
    cmd.arg("-jar")
        .arg(&jar_path)
        .arg("--server.port=8080");

    #[cfg(windows)]
    {
        const CREATE_NO_WINDOW: u32 = 0x08000000;
        cmd.creation_flags(CREATE_NO_WINDOW);
    }

    let child = cmd.spawn().map_err(|e| {
        format!(
            "Failed to launch Java executable. Ensure Java is installed and on PATH: {}",
            e
        )
    })?;

    lock.child = Some(child);
    lock.managed = true;

    Ok(format!("Backend launched from {:?}", jar_path))
}

#[tauri::command]
fn get_backend_status(state: State<'_, Mutex<BackendState>>) -> BackendStatus {
    let port = 8080;
    let online = check_port(port);
    let managed = state.lock().map(|s| s.managed).unwrap_or(false);

    BackendStatus {
        online,
        managed,
        port,
        message: if online {
            "Backend is active and accepting connections".into()
        } else {
            "Backend is starting or offline".into()
        },
    }
}

#[tauri::command]
fn launch_backend(
    app: AppHandle,
    state: State<'_, Mutex<BackendState>>,
) -> Result<BackendStatus, String> {
    start_backend_process(&app, &state)?;
    Ok(get_backend_status(state))
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let app = tauri::Builder::default()
        .manage(Mutex::new(BackendState::default()))
        .plugin(
            tauri_plugin_log::Builder::default()
                .level(log::LevelFilter::Info)
                .build(),
        )
        .invoke_handler(tauri::generate_handler![
            get_backend_status,
            launch_backend
        ])
        .setup(|app| {
            let handle = app.handle().clone();
            let state = app.state::<Mutex<BackendState>>();

            // Automatically attempt to start backend if not running
            if !check_port(8080) {
                if let Err(e) = start_backend_process(&handle, &state) {
                    log::warn!("Could not auto-start backend jar: {}", e);
                }
            } else {
                log::info!("Backend already responding on port 8080");
            }

            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("error while building tauri application");

    app.run(|app_handle, event| {
        if let tauri::RunEvent::Exit = event {
            let state = app_handle.state::<Mutex<BackendState>>();
            if let Ok(mut lock) = state.lock() {
                if let Some(mut child) = lock.child.take() {
                    log::info!("Terminating managed Spring Boot backend process...");
                    let _ = child.kill();
                    let _ = child.wait();
                }
            }
        }
    });
}
