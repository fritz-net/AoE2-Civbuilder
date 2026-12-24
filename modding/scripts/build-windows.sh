#! /bin/bash

# run this script from the modding directory: ./scripts/build-windows.sh
# Cross-compiles create-data-mod.exe on Linux to build-windows.
# Needs g++-mingw-w64-x86-64-posix, ninja and a vcpkg clone in VCPKG_ROOT, which builds the libraries.

set -e
cmake -G Ninja -S . -B build-windows -DSTATIC_COMPILE=TRUE -DCMAKE_BUILD_TYPE=Release \
	-DCMAKE_SYSTEM_NAME=Windows \
	-DCMAKE_C_COMPILER=x86_64-w64-mingw32-gcc-posix \
	-DCMAKE_CXX_COMPILER=x86_64-w64-mingw32-g++-posix \
	-DCMAKE_TOOLCHAIN_FILE="$VCPKG_ROOT/scripts/buildsystems/vcpkg.cmake" \
	-DVCPKG_TARGET_TRIPLET=x64-mingw-static-release
cmake --build build-windows --target create-data-mod
