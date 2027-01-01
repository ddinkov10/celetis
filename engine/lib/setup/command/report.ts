export class Report {
  diagnostic = false;

  output(text: string): void {
    (this.diagnostic ? process.stderr : process.stdout).write(text);
  }
  warn(message: string): void {
    this.output(`setup: warning: ${message}\n`);
  }
  review(path: string, evidence: string): void {
    this.warn(
      `${path}: ${evidence}; the owner must review this old wiring; setup preserves the content; follow https://github.com/ddinkov10/celetis/blob/main/plugins/celetis/docs/setup.md#review-old-wiring (plugins/celetis/docs/setup.md, "Review old wiring")`,
    );
  }
}
