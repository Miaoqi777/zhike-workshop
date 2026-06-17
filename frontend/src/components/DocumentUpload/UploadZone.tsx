import { Upload } from 'antd';
import { InboxOutlined } from '@ant-design/icons';
import type { UploadProps } from 'antd';

const { Dragger } = Upload;

interface Props {
  onFileSelect: (file: File) => void;
  accept?: string;
  maxSize?: number; // MB
}

export default function UploadZone({ onFileSelect, accept = '.pdf,.pptx,.srt,.vtt,.txt', maxSize = 100 }: Props) {
  const props: UploadProps = {
    accept,
    multiple: false,
    showUploadList: false,
    beforeUpload(file) {
      if (file.size > maxSize * 1024 * 1024) {
        return Upload.LIST_IGNORE; // Antd will show error from onDrop
      }
      onFileSelect(file);
      return false; // Prevent auto upload
    },
    onDrop(e) {
      console.log('Dropped files', e.dataTransfer.files);
    },
  };

  return (
    <Dragger {...props} className="upload-dragger">
      <p className="text-3xl mb-2"><InboxOutlined /></p>
      <p className="text-base text-gray-600">点击或拖拽文件到此区域上传</p>
      <p className="text-sm text-gray-400">
        支持 PDF / PPT / 字幕(.srt .vtt) / 文本(.txt)，最大 {maxSize}MB
      </p>
    </Dragger>
  );
}
