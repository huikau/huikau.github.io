// Small DOM helpers. Nothing here touches the document at import time, so it loads in Node.
export const $ = (id) => document.getElementById(id);

let cachedParams;
export const params = () => (cachedParams ??= new URLSearchParams(globalThis.location?.search ?? ""));

export const scene = () => document.querySelector(".scene");
