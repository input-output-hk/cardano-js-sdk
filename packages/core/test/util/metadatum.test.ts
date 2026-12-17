import { HexBlob } from '@cardano-sdk/util';
import { Metadatum } from '../../src/Cardano/types/AuxiliaryData';
import { TransactionMetadatum } from '../../src/Serialization';
import { asMetadatumArray, asMetadatumMap, jsonToMetadatum, metadatumToJson } from '../../src/util/metadatum';

const nestedJson = {
  '0000000000000000000000000000000000000000000000000000000000000000': {
    'NFT-001': {
      image: ['ipfs://some_hash1'],
      name: 'One',
      version: '1.0'
    },
    'NFT-002': {
      image: ['ipfs://some_hash2'],
      name: 'Two',
      version: '1.0'
    },
    'NFT-files': {
      description: ['NFT with different types of files'],
      files: [
        {
          mediaType: 'video/mp4',
          name: 'some name',
          src: 'ipfs://Qmb78QQ4RXxKQrteRn4X3WaMXXfmi2BU2dLjfWxuJoF2N5'
        },
        {
          mediaType: 'audio/mpeg',
          name: 'some name',
          src: ['ipfs://Qmb78QQ4RXxKQrteRn4X3WaMXXfmi2', 'BU2dLjfWxuJoF2Ny']
        }
      ],
      id: '1',
      image: ['ipfs://somehash'],
      mediaType: 'image/png',
      name: 'NFT with files',
      version: '1.0'
    }
  }
};

const nestedMetadatum: Metadatum = new Map([
  [
    '0000000000000000000000000000000000000000000000000000000000000000',
    new Map<Metadatum, Metadatum>([
      [
        'NFT-001',
        new Map<Metadatum, Metadatum>([
          ['image', ['ipfs://some_hash1']],
          ['name', 'One'],
          ['version', '1.0']
        ])
      ],
      [
        'NFT-002',
        new Map<Metadatum, Metadatum>([
          ['image', ['ipfs://some_hash2']],
          ['name', 'Two'],
          ['version', '1.0']
        ])
      ],
      [
        'NFT-files',
        new Map<Metadatum, Metadatum>([
          ['description', ['NFT with different types of files']],
          [
            'files',
            [
              new Map<Metadatum, Metadatum>([
                ['mediaType', 'video/mp4'],
                ['name', 'some name'],
                ['src', 'ipfs://Qmb78QQ4RXxKQrteRn4X3WaMXXfmi2BU2dLjfWxuJoF2N5']
              ]),
              new Map<Metadatum, Metadatum>([
                ['mediaType', 'audio/mpeg'],
                ['name', 'some name'],
                ['src', ['ipfs://Qmb78QQ4RXxKQrteRn4X3WaMXXfmi2', 'BU2dLjfWxuJoF2Ny']]
              ])
            ]
          ],
          ['id', '1'],
          ['image', ['ipfs://somehash']],
          ['mediaType', 'image/png'],
          ['name', 'NFT with files'],
          ['version', '1.0']
        ])
      ]
    ])
  ]
]);

describe('util.metadatum', () => {
  describe('asMetadatumMap', () => {
    it('returns argument if it is a MetadatumMap', () => {
      const metadatum: Metadatum = new Map([['some', 'metadatum']]);
      expect(asMetadatumMap(metadatum)).toBe(metadatum);
    });

    it('returns null for any other metadatum type', () => {
      const metadatum: Metadatum = [new Map([['some', 'metadatum']])];
      expect(asMetadatumMap(metadatum)).toBeNull();
    });
  });

  describe('asMetadatumArray', () => {
    it('returns argument if it is Metadatum[]', () => {
      const metadatum: Metadatum = [new Map([['some', 'metadatum']])];
      expect(asMetadatumArray(metadatum)).toBe(metadatum);
    });

    it('returns null for any other metadatum type', () => {
      const metadatum: Metadatum = new Map([['some', 'metadatum']]);
      expect(asMetadatumArray(metadatum)).toBeNull();
    });
  });

  describe('jsonToMetadatum', () => {
    it('returns the json object from a metadatum object', () => {
      const json = {
        field1: '1',
        field2: '2',
        field3: '3'
      };
      const metadatum: Metadatum = new Map([
        ['field1', '1'],
        ['field2', '2'],
        ['field3', '3']
      ]);

      expect(jsonToMetadatum(json)).toMatchObject(metadatum);
    });

    it('returns the json object from a nested metadatum object', () => {
      expect(jsonToMetadatum(nestedJson)).toMatchObject(nestedMetadatum);
    });
  });

  describe('metadatumToJson', () => {
    it('returns the metadatum object from a json object', () => {
      const json = {
        field1: '1',
        field2: '2',
        field3: '3'
      };
      const metadatum: Metadatum = new Map([
        ['field1', '1'],
        ['field2', '2'],
        ['field3', '3']
      ]);

      expect(metadatumToJson(metadatum)).toMatchObject(json);
    });

    it('returns the metadatum object from a nexted json object', () => {
      expect(metadatumToJson(nestedMetadatum)).toMatchObject(nestedJson);
    });

    it('keeps the first value of a repeated byte string, list or map key', () => {
      const keys: Array<() => Metadatum> = [
        () => new Uint8Array([1, 2]),
        () => ['a', 1n],
        () => new Map<Metadatum, Metadatum>([['a', new Uint8Array([1])]])
      ];
      for (const key of keys) {
        const metadatum: Metadatum = new Map<Metadatum, Metadatum>([
          [key(), 'first'],
          [key(), 'second']
        ]);
        expect(Object.values(metadatumToJson(metadatum))).toEqual(['first']);
      }
    });

    it('keeps the last value of different keys that convert to the same property', () => {
      const metadatum: Metadatum = new Map<Metadatum, Metadatum>([
        [1n, 'integer'],
        ['1', 'text']
      ]);
      expect(metadatumToJson(metadatum)).toEqual({ 1: 'text' });
    });

    it('drops a repeated key before different keys of the same property are resolved', () => {
      // { h'01': 1, "1": 2, h'01': 3 }
      const metadatum = TransactionMetadatum.fromCbor(HexBlob('a3410101613102410103')).toCore();
      expect(metadatumToJson(metadatum)).toEqual({ 1: 2n });
    });
  });
});
