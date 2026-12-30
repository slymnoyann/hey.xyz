import type { HttpTransport, HttpTransportConfig } from "viem";
import { http } from "viem";
import { PRIMARY_LENS_RPC_URL } from "@/data/rpcs";

const BATCH_SIZE = 50;
const BATCH_WAIT_MS = 16;

const httpBatchOptions: HttpTransportConfig = {
  batch: { batchSize: BATCH_SIZE, wait: BATCH_WAIT_MS }
};

const getRpc = (): HttpTransport =>
  http(PRIMARY_LENS_RPC_URL, httpBatchOptions);

export default getRpc;
