/** Short commit id of this build, or "local". */
declare const __COMMIT__: string

// Both come from tools/split-names.ts.
declare module '*/names.data.json?short' {
  const names: import('../content/types').Name[]
  export default names
}
declare module '*/names.data.json?commentary' {
  const commentaries: import('../content/types').Commentary[]
  export default commentaries
}
