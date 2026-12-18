'use client';

import type { UploadFile } from "antd/es/upload/interface";
import { useEffect, useState } from "react";
import { useFormContext } from "react-hook-form";
import ImageDropZone from "./ImageDropZone";

type ImageUploadProps = {
    name: string;
    /** Kept for compatibility with existing callers; the drop zone has its own wording. */
    buttonLabel?: string;
};

/** react-hook-form image field: drag & drop, click to browse, or Ctrl+V. The File is put in the form value `name`. */
const UploadImage = ({ name }: ImageUploadProps) => {
    const [fileList, setFileList] = useState<UploadFile[]>([]);
    const { setValue, formState: { isSubmitSuccessful } } = useFormContext();

    useEffect(() => {
        if (isSubmitSuccessful) setFileList([]);
    }, [isSubmitSuccessful]);

    return (
        <ImageDropZone
            fileList={fileList}
            maxSizeMb={5}
            onChange={(files) => {
                setFileList(files);
                setValue(name, files[0]?.originFileObj);
            }}
        />
    );
};

export default UploadImage;
