declare module '@mixmark-io/domino' {
  export interface DominoElement {
    readonly nodeType: number;
    readonly nodeName: string;
    textContent: string | null;
    readonly childNodes: ArrayLike<DominoElement>;
    readonly classList: { contains(token: string): boolean };
    matches(selectors: string): boolean;
    querySelector(selectors: string): DominoElement | null;
    getAttribute(name: string): string | null;
    hasAttribute(name: string): boolean;
    querySelectorAll(selectors: string): ArrayLike<DominoElement>;
  }
  export function createDocument(html: string): { readonly body: DominoElement };
}
