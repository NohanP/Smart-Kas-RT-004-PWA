import "server-only";
import { Files } from "files-sdk";
import { neon } from "files-sdk/neon";

export const FOTO_KAS_BUCKET = "foto-kas";
export const FOTO_KAS_URI_PREFIX = "neon-storage://foto-kas/";

/**
 * Branch-scoped Neon Object Storage client for the "uploads" bucket
 * declared in neon.ts. Resolves AWS_ENDPOINT_URL_S3, AWS_REGION,
 * AWS_ACCESS_KEY_ID, and AWS_SECRET_ACCESS_KEY automatically from env.
 */
export const uploadsBucket = new Files({
  adapter: neon({
    bucket: "uploads",
  }),
});

/**
 * Branch-scoped Neon Object Storage client for the private "foto-kas" bucket
 * used to store all PWA transaction and petty cash receipt photos.
 */
export const fotoKasBucket = new Files({
  adapter: neon({
    bucket: FOTO_KAS_BUCKET,
  }),
});
