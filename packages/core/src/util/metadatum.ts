/* eslint-disable @typescript-eslint/no-explicit-any */
import { InvalidArgumentError } from '@cardano-sdk/util';
import { bytesToHex } from './misc';
import type { Metadatum, MetadatumMap } from '../Cardano/types/AuxiliaryData';

/**
 * @returns {MetadatumMap | null} null if Metadatum is not MetadatumMap
 */
export const asMetadatumMap = (metadatum: Metadatum | undefined): MetadatumMap | null => {
  if (metadatum instanceof Map) {
    return metadatum;
  }
  return null;
};

/**
 * @returns {Metadatum[] | null} null if Metadatum is not an array of metadatum
 */
export const asMetadatumArray = (metadatum: Metadatum | undefined): Metadatum[] | null => {
  if (Array.isArray(metadatum)) {
    return metadatum;
  }
  return null;
};

/**
 * Converts any json object to Metadatum.
 *
 * @param json The json object to be converted.
 * @returns The metadatum.
 */
export const jsonToMetadatum = (json: any): Metadatum => {
  if (json === null) throw new InvalidArgumentError('json', 'JSON value can not be null');
  switch (typeof json) {
    case 'boolean':
    case 'undefined':
      throw new InvalidArgumentError('json', `JSON value can not be ${typeof json}`);
    case 'number':
    case 'bigint': {
      return BigInt(json);
    }
    case 'string':
      return String(json);
    default: {
      if (Array.isArray(json)) {
        const array = [];
        for (const metadataItem of json) {
          array.push(jsonToMetadatum(metadataItem));
        }
        return array;
      } else if (ArrayBuffer.isView(json)) {
        return new Uint8Array(json.buffer);
      }

      const metadataMap = new Map<Metadatum, Metadatum>();

      for (const key in json) {
        const val = json[key];
        metadataMap.set(jsonToMetadatum(key), jsonToMetadatum(val));
      }

      return metadataMap;
    }
  }
};

/** Identifies a metadatum by its type and content, two keys of a map are the same key when their ids match. */
const metadatumId = (metadatum: Metadatum): string => {
  if (typeof metadatum === 'bigint') return `i${metadatum}`;
  if (typeof metadatum === 'string') return JSON.stringify(metadatum);
  if (ArrayBuffer.isView(metadatum)) return `h${bytesToHex(metadatum)}`;
  if (Array.isArray(metadatum)) return `[${metadatum.map(metadatumId).join(',')}]`;
  if (metadatum instanceof Map) return `{${[...metadatum].map((entry) => entry.map(metadatumId).join(':')).join(',')}}`;
  return String(metadatum);
};

/** The entries of a map without the later entries of a repeated key. */
const firstEntryOfEachKey = (map: MetadatumMap): Array<[Metadatum, Metadatum]> => {
  const entries = new Map<string, [Metadatum, Metadatum]>();
  for (const entry of map) {
    const id = metadatumId(entry[0]);
    if (!entries.has(id)) entries.set(id, entry);
  }
  return [...entries.values()];
};

/**
 * Converts any Metadatum object to json.
 *
 * A repeated key of a map keeps its first value, a json object cannot hold the others. Different keys can
 * convert to the same property, such as the byte string 0x01 and the text '1', then the later of their
 * first entries sets the property.
 *
 * @param metadatum The metadatum to be converted to json.
 * @returns The json object.
 */
export const metadatumToJson = (metadatum: Metadatum): any => {
  if (metadatum === null) throw new InvalidArgumentError('data', 'Metadatum value can not be null');

  switch (typeof metadatum) {
    case 'boolean':
    case 'undefined':
    case 'number':
      throw new InvalidArgumentError('metadatum', `Metadatum value can not be ${typeof metadatum}`);
    case 'bigint': {
      return metadatum;
    }
    case 'string':
      return metadatum;
    default: {
      if (Array.isArray(metadatum)) {
        const array = [];
        for (const metadataItem of metadatum) {
          array.push(metadatumToJson(metadataItem));
        }
        return array;
      } else if (ArrayBuffer.isView(metadatum)) {
        return new Uint8Array(metadatum);
      }
      return Object.fromEntries(
        firstEntryOfEachKey(metadatum).map(([key, value]) => [metadatumToJson(key), metadatumToJson(value)])
      );
    }
  }
};
