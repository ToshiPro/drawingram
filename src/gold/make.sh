#!/bin/sh
# engine.c -> ../../gold/engine.wasm
cd "$(dirname "$0")" && clang --target=wasm32 -O3 -ffast-math -mbulk-memory -msimd128 -fno-builtin-memset -nostdlib -fvisibility=hidden -Wl,--no-entry -Wl,--export-dynamic -Wl,--strip-all -Wl,--initial-memory=33554432 -Wl,--max-memory=1073741824 -Wl,-z,stack-size=65536 engine.c -o ../../gold/engine.wasm && ls -la ../../gold
