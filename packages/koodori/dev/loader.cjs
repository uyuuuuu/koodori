// Opt-in development-only webpack instrumentation. No source files are written here.
module.exports = function (source) {
  const callback = this.async();
  const root = this.getOptions().root || this.rootContext;
  import('./instrument.js').then(({instrumentSource})=>callback(null,instrumentSource(root,this.resourcePath,source)),callback);
};
