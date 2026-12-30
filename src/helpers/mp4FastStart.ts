/**
 * Most phones and editors write an MP4's index (`moov`) after the pictures. A
 * browser then needs three requests before the first frame: the head, the tail
 * with the index, and the head again. Moving the index to the front lets one
 * request start playback. Only the order of the parts changes; picture and
 * sound bytes are untouched.
 */
interface Mp4Box {
  end: number;
  start: number;
  type: string;
}

/** An index is a few KB to a few MB; anything above this is not one. */
const MAX_INDEX_BYTES = 32 * 1024 * 1024;
const CONTAINERS = new Set(["edts", "mdia", "minf", "moov", "stbl", "trak"]);

const readType = (view: DataView, offset: number): string =>
  String.fromCharCode(
    view.getUint8(offset),
    view.getUint8(offset + 1),
    view.getUint8(offset + 2),
    view.getUint8(offset + 3)
  );

const readTopLevelBoxes = async (file: Blob): Promise<Mp4Box[] | null> => {
  const boxes: Mp4Box[] = [];
  let start = 0;

  while (start + 8 <= file.size) {
    const header = new DataView(
      await file.slice(start, start + 16).arrayBuffer()
    );
    let size = header.getUint32(0);

    if (size === 1 && header.byteLength >= 16) {
      size = Number(header.getBigUint64(8));
    } else if (size === 0) {
      size = file.size - start;
    }

    if (size < 8 || start + size > file.size) {
      return null;
    }

    boxes.push({ end: start + size, start, type: readType(header, 4) });
    start += size;
  }

  return start === file.size ? boxes : null;
};

/** Adds `shift` to every chunk position; false when that is not possible. */
const shiftChunkOffsets = (
  view: DataView,
  from: number,
  to: number,
  shift: number
): boolean => {
  let offset = from;

  while (offset + 8 <= to) {
    const size = view.getUint32(offset);
    const type = readType(view, offset + 4);

    if (size < 8 || offset + size > to || type === "cmov") {
      return false;
    }

    const end = offset + size;

    if (CONTAINERS.has(type)) {
      if (!shiftChunkOffsets(view, offset + 8, end, shift)) {
        return false;
      }
    } else if (type === "stco" || type === "co64") {
      const width = type === "stco" ? 4 : 8;
      const count = size >= 16 ? view.getUint32(offset + 12) : -1;

      if (count < 0 || 16 + count * width > size) {
        return false;
      }

      for (let index = 0; index < count; index += 1) {
        const at = offset + 16 + index * width;

        if (width === 4) {
          const next = view.getUint32(at) + shift;

          if (next > 0xff_ff_ff_ff) {
            return false;
          }

          view.setUint32(at, next);
        } else {
          view.setBigUint64(at, view.getBigUint64(at) + BigInt(shift));
        }
      }
    }

    offset = end;
  }

  return offset === to;
};

/** The same video with its index first, or the file itself if it can't be. */
export const moveMp4IndexToFront = async (file: File): Promise<File> => {
  try {
    const boxes = await readTopLevelBoxes(file);
    const indexes = boxes?.filter((box) => box.type === "moov") ?? [];
    const [index] = indexes;
    const firstMedia = boxes?.find((box) => box.type === "mdat");

    if (
      !boxes ||
      !index ||
      !firstMedia ||
      indexes.length !== 1 ||
      boxes[0].type !== "ftyp" ||
      index.start < firstMedia.start ||
      index.end - index.start > MAX_INDEX_BYTES ||
      boxes.some((box) => box.type === "moof") ||
      // Media after the index does not move, so one shift would not fit all.
      boxes.some((box) => box.type === "mdat" && box.start > index.start)
    ) {
      return file;
    }

    const bytes = await file.slice(index.start, index.end).arrayBuffer();

    if (
      !shiftChunkOffsets(
        new DataView(bytes),
        0,
        bytes.byteLength,
        bytes.byteLength
      )
    ) {
      return file;
    }

    const headEnd = boxes[0].end;

    return new File(
      [
        file.slice(0, headEnd),
        bytes,
        file.slice(headEnd, index.start),
        file.slice(index.end)
      ],
      file.name,
      { lastModified: file.lastModified, type: file.type }
    );
  } catch {
    return file;
  }
};
