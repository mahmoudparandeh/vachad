// jsdom does not implement scrolling. Keep this browser-only feature at the test boundary.
if (!HTMLElement.prototype.scrollIntoView) {
  HTMLElement.prototype.scrollIntoView = () => undefined;
}
