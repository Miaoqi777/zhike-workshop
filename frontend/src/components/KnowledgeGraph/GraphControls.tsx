import { Space, Button, Tooltip } from 'antd';
import { ZoomInOutlined, ZoomOutOutlined, AimOutlined, ExpandOutlined } from '@ant-design/icons';

interface GraphControlsProps {
  onZoomIn?: () => void;
  onZoomOut?: () => void;
  onReset?: () => void;
  onFitView?: () => void;
}

export default function GraphControls({ onZoomIn, onZoomOut, onReset, onFitView }: GraphControlsProps) {
  return (
    <Space.Compact className="absolute top-4 right-4 z-10">
      <Tooltip title="放大">
        <Button icon={<ZoomInOutlined />} onClick={onZoomIn} />
      </Tooltip>
      <Tooltip title="缩小">
        <Button icon={<ZoomOutOutlined />} onClick={onZoomOut} />
      </Tooltip>
      <Tooltip title="重置视图">
        <Button icon={<AimOutlined />} onClick={onReset} />
      </Tooltip>
      <Tooltip title="适配窗口">
        <Button icon={<ExpandOutlined />} onClick={onFitView} />
      </Tooltip>
    </Space.Compact>
  );
}
