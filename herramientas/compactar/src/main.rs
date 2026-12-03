use std::env;
use std::fs::{self, File, OpenOptions};
use std::io::{self, BufReader, BufWriter, Write};
use std::path::Path;
use std::process::ExitCode;

fn transform(mode: &str, source: File, target: File) -> io::Result<()> {
    let mut reader = BufReader::new(source);
    let mut writer = BufWriter::new(target);
    if mode == "comprimir" {
        let mut encoder = zstd::stream::Encoder::new(writer, 17)?;
        // Mantiene pequeña la ventana de decodificación de cada solicitud.
        encoder.window_log(20)?;
        encoder.include_checksum(true)?;
        io::copy(&mut reader, &mut encoder)?;
        writer = encoder.finish()?;
    } else {
        let mut decoder = zstd::stream::Decoder::with_buffer(reader)?;
        decoder.window_log_max(20)?;
        io::copy(&mut decoder, &mut writer)?;
    }
    writer.flush()
}

fn main() -> ExitCode {
    let args: Vec<_> = env::args_os().skip(1).collect();
    let [mode, source, target] = args.as_slice() else {
        eprintln!("Uso: acr-compactar <comprimir|restaurar> <entrada> <salida>");
        return ExitCode::FAILURE;
    };
    let Some(mode @ ("comprimir" | "restaurar")) = mode.to_str() else {
        eprintln!("Operación desconocida");
        return ExitCode::FAILURE;
    };
    let result = (|| -> io::Result<()> {
        let source = File::open(source)?;
        let target_path = Path::new(target);
        let target = OpenOptions::new().write(true).create_new(true).open(target_path)?;
        let result = transform(mode, source, target);
        if result.is_err() {
            let _ = fs::remove_file(target_path);
        }
        result
    })();
    match result {
        Ok(()) => ExitCode::SUCCESS,
        Err(error) => {
            eprintln!("acr-compactar: {error}");
            ExitCode::FAILURE
        }
    }
}
