import { Injectable } from '@nestjs/common';
import { Observable, from, of } from 'rxjs';
import {
  concatMap, takeWhile, map, expand,
} from 'rxjs/operators';
import { Response } from 'express';

@Injectable()
export class StreamingService {
  private streamData(dataObservable: Observable<any>, res: Response): void {
    dataObservable.subscribe({
      next: (event) => res.write(event),
      error: (err) => res.end(JSON.stringify({ error: err.message })),
      complete: () => res.end(),
    });
  }

  private createDataObservable(fetchFunc: Observable<any>): Observable<string> {
    return fetchFunc.pipe(
      map((batch) => `event: streaming\ndata: ${JSON.stringify(batch)}\n\n`),
    );
  }

  streamDataWithLimit(
    createFetchFunc: (offset: number) => Observable<any>,
    res: Response,
    limit: number,
  ): void {
    let offset = 0;

    const dataObservable = from(createFetchFunc(offset)).pipe(
      expand(() => {
        offset += limit;
        return createFetchFunc(offset);
      }),
      takeWhile((batch) => batch.length >= limit, true),
      concatMap((batch) => this.createDataObservable(of(batch))),

    );

    this.streamData(dataObservable, res);
  }

  streamFilteredDataWithLimit(
    createFetchFunc: (offset: number) => Observable<any>,
    res: Response,
    limit: number,
  ): void {
    let offset = 0;

    const dataObservable = from(createFetchFunc(offset)).pipe(
      expand(() => {
        offset += limit;
        return createFetchFunc(offset);
      }),
      takeWhile((batch: { data: any[], fullLength: number }) => batch.fullLength >= limit, true),
      concatMap((batch) => this.createDataObservable(of(batch.data))),

    );

    this.streamData(dataObservable, res);
  }

  streamDataWithRange(
    createFetchFunc: (condition: any) => Observable<any>,
    res: Response,
    range: any[],
  ): void {
    const dataObservable = from(range).pipe(
      concatMap((condition) => createFetchFunc(condition)),
      concatMap((batch) => this.createDataObservable(of(batch))),
    );

    this.streamData(dataObservable, res);
  }
}
