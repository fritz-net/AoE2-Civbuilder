cmake_minimum_required(VERSION 3.10)
project(create-data-mod VERSION 1.0)
# Abort on out-of-bounds access instead of writing a broken dat file. Only debug builds of GCC 15+ do that by default.
set(CMAKE_CXX_FLAGS "${CMAKE_CXX_FLAGS} -static-libstdc++ -D_GLIBCXX_ASSERTIONS")
if(WIN32)
    # Cross-compiled with MinGW and vcpkg, see .github/workflows/windows-build.yml.
    # One exe without extra DLLs, and the same stack size as on Linux.
    list(PREPEND CMAKE_MODULE_PATH ${CMAKE_CURRENT_SOURCE_DIR}/cmake/windows)
    set(CMAKE_EXE_LINKER_FLAGS "${CMAKE_EXE_LINKER_FLAGS} -static -Wl,--stack,8388608")
endif()
# Debian puts the headers in include/jsoncpp/json, others in include/json
find_path(JSONCPP_INCLUDE_DIR json/json.h PATH_SUFFIXES jsoncpp REQUIRED)
find_library(JSONCPP_LIBRARY jsoncpp REQUIRED)
add_subdirectory(genieutils EXCLUDE_FROM_ALL)
include_directories(
        "genieutils/include"
        "."
        ${JSONCPP_INCLUDE_DIR}
)
add_executable(
    create-data-mod
    create-data-mod.cpp
    buttonlayout.cpp
    civbuilder.cpp
    helpers.cpp
)
set_property(TARGET create-data-mod PROPERTY CXX_STANDARD 17)
target_link_libraries(create-data-mod genieutils ${JSONCPP_LIBRARY})

add_executable(
    extract-dat-info
    extract-dat-info.cpp
)
set_property(TARGET extract-dat-info PROPERTY CXX_STANDARD 17)
target_link_libraries(extract-dat-info genieutils ${JSONCPP_LIBRARY})

add_executable(
    dump-civs
    dump-civs.cpp
)
set_property(TARGET dump-civs PROPERTY CXX_STANDARD 17)
target_link_libraries(dump-civs genieutils ${JSONCPP_LIBRARY})

add_executable(
    generate-enums
    generate-enums.cpp
)
set_property(TARGET generate-enums PROPERTY CXX_STANDARD 17)
target_link_libraries(generate-enums ${JSONCPP_LIBRARY})
