// حشوات توافق لمتصفحات WebView القديمة (Chrome < 73). يجب أن تُستورد أولًا في وحدتي الإقلاع.
(function () {
  if (typeof self !== 'undefined' && typeof self.globalThis === 'undefined') {
    Object.defineProperty(self, 'globalThis', { value: self, configurable: true, writable: true });
  }
  if (!Object.fromEntries) {
    Object.fromEntries = function (entries) {
      const o = {};
      for (const pair of entries) { o[pair[0]] = pair[1]; }
      return o;
    };
  }
})();
export {};
