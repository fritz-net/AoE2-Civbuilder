# Replaces genieutils' FindIconv.cmake in Windows builds. genieutils needs iconv only to read
# language DLLs, which we don't use, so report it as missing without failing the build.
set(Iconv_FOUND TRUE)
set(ICONV_FOUND FALSE)
