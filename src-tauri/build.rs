fn main() {
    println!("cargo:rustc-check-cfg=cfg(cellz_gameinput)");
    println!("cargo:rerun-if-changed=src/gameinput_background.cpp");
    if std::env::var("CARGO_CFG_TARGET_OS").as_deref() == Ok("windows")
        && std::env::var("CARGO_CFG_TARGET_ENV").as_deref() == Ok("msvc")
        && !cfg!(feature = "win7")
    {
        let mut build = cc::Build::new();
        build.cpp(true).file("src/gameinput_background.cpp");
        if build.try_compile("cellz_gameinput").is_ok() {
            println!("cargo:rustc-cfg=cellz_gameinput");
        }
    }
    println!("cargo:rerun-if-env-changed=KUROCAT_YY_THUNKS_OBJ");
    println!("cargo:rerun-if-env-changed=KUROCAT_VC_LTL_LIB");
    println!("cargo:rerun-if-env-changed=KUROCAT_WIN7_OLE32_SHIM_OBJ");
    #[cfg(feature = "win7")]
    {
        if let Ok(vc_ltl) = std::env::var("KUROCAT_VC_LTL_LIB") {
            let trimmed = vc_ltl.trim();
            if !trimmed.is_empty() {
                println!("cargo:rustc-link-search=native={}", trimmed);
            }
        }
        if let Ok(shim) = std::env::var("KUROCAT_WIN7_OLE32_SHIM_OBJ") {
            for part in shim.split(';') {
                let trimmed = part.trim();
                if !trimmed.is_empty() {
                    println!("cargo:rustc-link-arg-bin=KuroCat={}", trimmed);
                }
            }
        }
        if let Ok(obj) = std::env::var("KUROCAT_YY_THUNKS_OBJ") {
            let trimmed = obj.trim();
            if !trimmed.is_empty() {
                println!("cargo:rustc-link-arg-bin=KuroCat={}", trimmed);
                println!("cargo:rustc-link-arg-bin=KuroCat=/SUBSYSTEM:WINDOWS,6.01");
            }
        }
    }
    tauri_build::build()
}
