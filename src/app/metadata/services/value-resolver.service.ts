import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class ValueResolverService {
  resolve(
    data: unknown,
    dataPath: string | null | undefined,
    fieldKey: string,
  ): unknown {
    const normalizedFieldKey = fieldKey.trim();

    if (!normalizedFieldKey) {
      return undefined;
    }

    const owner = this.resolvePath(
      data,
      dataPath,
    );

    return this.readProperty(
      owner,
      normalizedFieldKey,
    );
  }

  resolvePath(
    data: unknown,
    dataPath: string | null | undefined,
  ): unknown {
    const segments = this.toPathSegments(dataPath);

    if (segments.length === 0) {
      return data;
    }

    let current: unknown = data;

    for (const segment of segments) {
      current = this.readProperty(
        current,
        segment,
      );

      if (current === undefined) {
        return undefined;
      }
    }

    return current;
  }

  private toPathSegments(
    dataPath: string | null | undefined,
  ): readonly string[] {
    if (!dataPath?.trim()) {
      return [];
    }

    return dataPath
      .split('.')
      .map((segment) => segment.trim())
      .filter((segment) => segment.length > 0);
  }

  private readProperty(
    data: unknown,
    key: string,
  ): unknown {
    if (
      typeof data !== 'object' ||
      data === null ||
      !Object.prototype.hasOwnProperty.call(data, key)
    ) {
      return undefined;
    }

    return (
      data as Readonly<Record<string, unknown>>
    )[key];
  }
}