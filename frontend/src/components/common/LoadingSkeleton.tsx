import { Skeleton, Card } from 'antd';

interface Props {
  rows?: number;
  type?: 'card' | 'list' | 'detail';
}

export default function LoadingSkeleton({ rows = 3, type = 'card' }: Props) {
  if (type === 'list') {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} active avatar paragraph={{ rows: 1 }} />
        ))}
      </div>
    );
  }

  if (type === 'detail') {
    return (
      <div className="space-y-4">
        <Skeleton active paragraph={{ rows: 1 }} />
        <Skeleton active paragraph={{ rows: rows }} />
      </div>
    );
  }

  return (
    <Card>
      <Skeleton active paragraph={{ rows }} />
    </Card>
  );
}
