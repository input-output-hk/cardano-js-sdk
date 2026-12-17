import { ConstrPlutusData, PlutusData, PlutusList, PlutusMap } from '../types';
import { Logger } from 'ts-log';
import { TextDecoder } from 'web-encoding';

export const isPlutusBoundedBytes = (plutusData: unknown): plutusData is Uint8Array => ArrayBuffer.isView(plutusData);

export const isAnyPlutusDataCollection = (
  plutusData: unknown
): plutusData is PlutusList | PlutusMap | ConstrPlutusData =>
  typeof plutusData === 'object' && !isPlutusBoundedBytes(plutusData);

export const isPlutusList = (plutusData: unknown): plutusData is PlutusList =>
  isAnyPlutusDataCollection(plutusData) && 'items' in plutusData;

export const isPlutusMap = (plutusData: unknown): plutusData is PlutusMap =>
  isAnyPlutusDataCollection(plutusData) && 'data' in plutusData;

export const isConstrPlutusData = (plutusData: unknown): plutusData is ConstrPlutusData =>
  isAnyPlutusDataCollection(plutusData) && 'fields' in plutusData;

export const isPlutusBigInt = (plutusData: unknown): plutusData is bigint => typeof plutusData === 'bigint';

const utf8Decoder = new TextDecoder('utf8', { fatal: true });
// Keeps a leading BOM, so different keys never convert to the same string
const utf8KeyDecoder = new TextDecoder('utf8', { fatal: true, ignoreBOM: true });

const tryConvertPlutusDataToUtf8String = (data: PlutusData, decoder = utf8Decoder): PlutusData | string => {
  if (!isPlutusBoundedBytes(data)) return data;
  try {
    return decoder.decode(data);
  } catch {
    return data;
  }
};

export const tryConvertPlutusMapToUtf8Record = (
  map: PlutusMap,
  logger: Logger
): Partial<Record<string, string | PlutusData>> => {
  const entries = new Map<string, string | PlutusData>();
  for (const [key, value] of map.data.entries()) {
    const keyAsStr = tryConvertPlutusDataToUtf8String(key, utf8KeyDecoder);
    if (typeof keyAsStr !== 'string') {
      logger.warn('Failed to decode plutus map key', key);
      continue;
    }
    // The first value of a repeated key wins, same as Serialization.PlutusMap.get()
    if (entries.has(keyAsStr)) continue;
    entries.set(keyAsStr, tryConvertPlutusDataToUtf8String(value));
  }
  // Object.fromEntries stores a '__proto__' key as any other key, and the record keeps the Object prototype
  return Object.fromEntries(entries);
};
