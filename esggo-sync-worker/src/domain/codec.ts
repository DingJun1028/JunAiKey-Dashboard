import { pack, unpack } from 'msgpackr';

export const MSGPACK_CONTENT_TYPE = 'application/x-msgpack';

export function encodePacket<T>(data: T, acceptMsgPack: boolean): {
  body: BodyInit;
  contentType: string;
} {
  if (acceptMsgPack) {
    const bytes = pack(data);
    return {
      body: bytes as unknown as BodyInit,
      contentType: MSGPACK_CONTENT_TYPE,
    };
  }
  return {
    body: JSON.stringify(data),
    contentType: 'application/json; charset=utf-8',
  };
}

export async function decodeRequestPacket(req: Request): Promise<unknown> {
  const contentType = req.headers.get('content-type') ?? '';
  if (contentType.includes(MSGPACK_CONTENT_TYPE)) {
    const buffer = await req.arrayBuffer();
    return unpack(new Uint8Array(buffer));
  }
  return req.json();
}
