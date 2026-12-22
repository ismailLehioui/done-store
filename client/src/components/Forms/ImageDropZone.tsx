'use client';

import { CloudUploadOutlined } from "@ant-design/icons";
import { message, Upload } from "antd";
import type { RcFile, UploadFile } from "antd/es/upload/interface";
import { useEffect, useRef } from "react";

type ImageDropZoneProps = {
    fileList: UploadFile[];
    onChange: (fileList: UploadFile[]) => void;
    /** 1 = a new image replaces the current one. */
    maxCount?: number;
    /** Max size per image, in MB. */
    maxSizeMb?: number;
    /** Ctrl+V anywhere on the page adds the copied image while true (e.g. while its modal is open). */
    pasteActive?: boolean;
    hint?: string;
    disabled?: boolean;
};

const toUploadFile = (file: File, index: number): UploadFile => {
    const uid = `img-${Date.now()}-${index}`;
    return {
        uid,
        name: file.name || `image-collee-${index + 1}.png`,
        status: "done",
        originFileObj: Object.assign(file, { uid }) as RcFile,
        thumbUrl: URL.createObjectURL(file),
    };
};

/**
 * Shared image picker: drag & drop, click to browse, or paste with Ctrl+V (no click needed).
 * Files stay in the browser; the parent form sends them on save.
 */
const ImageDropZone = ({
    fileList, onChange, maxCount = 1, maxSizeMb = 8, pasteActive = true, hint, disabled,
}: ImageDropZoneProps) => {
    // keep the latest values for the window paste listener
    const latest = useRef({ fileList, onChange });
    latest.current = { fileList, onChange };

    const accept = (files: File[]) => {
        const images = files.filter((file) => file.type.startsWith("image/"));
        if (!images.length) return [];
        const tooBig = images.find((file) => file.size > maxSizeMb * 1024 * 1024);
        if (tooBig) {
            message.error(`Image trop lourde (${maxSizeMb} Mo maximum).`);
            return [];
        }
        return images;
    };

    const add = (files: File[]) => {
        const images = accept(files);
        if (!images.length) return;
        const { fileList: current, onChange: emit } = latest.current;
        if (maxCount === 1) {
            emit([toUploadFile(images[0], 0)]);
            return;
        }
        const room = maxCount - current.length;
        if (room <= 0) {
            message.error(`${maxCount} images maximum.`);
            return;
        }
        emit([...current, ...images.slice(0, room).map(toUploadFile)]);
    };

    useEffect(() => {
        if (!pasteActive || disabled) return;
        const onPaste = (event: ClipboardEvent) => {
            const files = Array.from(event.clipboardData?.files || []);
            if (!files.some((file) => file.type.startsWith("image/"))) return; // text paste: leave it alone
            event.preventDefault();
            add(files);
            message.success("Image collée.");
        };
        window.addEventListener("paste", onPaste);
        return () => window.removeEventListener("paste", onPaste);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [pasteActive, disabled, maxCount, maxSizeMb]);

    return (
        <Upload.Dragger
            accept="image/*"
            listType="picture"
            multiple={maxCount > 1}
            fileList={fileList}
            disabled={disabled}
            beforeUpload={(file, batch) => {
                if (file === batch[0]) add(batch as File[]);
                return Upload.LIST_IGNORE;
            }}
            onRemove={(file) => {
                onChange(fileList.filter((item) => item.uid !== file.uid));
                return true;
            }}
            style={{ background: "var(--color-bg)" }}
        >
            <p className="ant-upload-drag-icon" style={{ marginBottom: 6 }}><CloudUploadOutlined /></p>
            <p className="ant-upload-text" style={{ fontSize: 14 }}>Glissez-déposez votre image ici ou cliquez pour choisir</p>
            <p className="ant-upload-hint" style={{ fontSize: 12 }}>
                {hint || "Ou faites simplement Ctrl+V pour coller une image"} · {maxSizeMb} Mo max
                {maxCount > 1 ? ` · ${fileList.length}/${maxCount}` : ""}
            </p>
        </Upload.Dragger>
    );
};

export default ImageDropZone;
