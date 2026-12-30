/**
 * Public-client surface for background reads. Mount callers (premium badge)
 * only after idle so this graph does not compete with home/profile LCP.
 */
export { createPublicClient, http } from "viem";
