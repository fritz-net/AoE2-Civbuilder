// Node runs our .ts files directly as ES modules, but jest needs CommonJS
const ts = require('typescript');

module.exports = {
  process(source, fileName) {
    const { outputText } = ts.transpileModule(source.replaceAll('import.meta.dirname', '__dirname').replaceAll('import.meta.filename', '__filename'), {
      fileName,
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true, inlineSourceMap: true },
    });
    return { code: outputText };
  },
};
