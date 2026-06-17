import { useEffect, useRef } from 'react';
import * as echarts from 'echarts/core';
import { GraphChart } from 'echarts/charts';
import {
  TooltipComponent, LegendComponent, ToolboxComponent,
} from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
import type { GraphNode, GraphLink } from '@/types/knowledge';

echarts.use([GraphChart, TooltipComponent, LegendComponent, ToolboxComponent, CanvasRenderer]);

interface GraphCanvasProps {
  nodes: GraphNode[];
  links: GraphLink[];
  onNodeClick?: (node: GraphNode) => void;
  height?: string | number;
}

const relationLabels: Record<string, string> = {
  prerequisite: '前置依赖',
  related: '相关',
  contains: '包含',
  extends: '扩展',
  applies: '应用',
};

export default function GraphCanvas({ nodes, links, onNodeClick, height = '100%' }: GraphCanvasProps) {
  const chartRef = useRef<HTMLDivElement>(null);
  const instanceRef = useRef<echarts.ECharts | null>(null);

  useEffect(() => {
    if (!chartRef.current) return;

    if (!instanceRef.current) {
      instanceRef.current = echarts.init(chartRef.current, undefined, {
        renderer: 'canvas',
      });
    }

    const categories = [
      { name: '概念', itemStyle: { color: '#1890ff' } },
      { name: '公式', itemStyle: { color: '#f5222d' } },
      { name: '代码', itemStyle: { color: '#52c41a' } },
      { name: '案例', itemStyle: { color: '#faad14' } },
      { name: '流程', itemStyle: { color: '#722ed1' } },
    ];

    const option: echarts.EChartsOption = {
      tooltip: {
        formatter: (params: any) => {
          if (params.dataType === 'edge') {
            const lt = relationLabels[params.data.relation_type] || params.data.relation_type;
            return `${params.data.source} → ${params.data.target}<br/>关系: ${lt}`;
          }
          return `
            <div class="graph-node-tooltip">
              <strong>${params.data.name}</strong><br/>
              分类: ${params.data.category || '-'} | 难度: ${'⭐'.repeat(params.data.difficulty || 1)}<br/>
              ${params.data.description || ''}
            </div>
          `;
        },
      },
      legend: {
        data: categories.map((c) => c.name),
        bottom: 10,
        textStyle: { fontSize: 12 },
      },
      toolbox: {
        feature: {
          restore: { title: '重置' },
          saveAsImage: { title: '保存图片' },
        },
        right: 20,
        top: 10,
      },
      series: [
        {
          type: 'graph',
          layout: 'force',
          categories,
          data: nodes.map((n) => ({
            ...n,
            symbolSize: n.symbolSize || 30,
          })),
          links: links.map((l) => ({
            source: l.source,
            target: l.target,
            label: {
              show: true,
              formatter: relationLabels[l.relation_type]?.slice(0, 2) || l.relation_type,
              fontSize: 10,
              color: '#999',
            },
            relation_type: l.relation_type,
            weight: l.weight,
            lineStyle: {
              curveness: 0.2,
              opacity: 0.6,
              width: Math.max(1, l.weight * 2),
            },
          })),
          roam: true,
          draggable: true,
          force: {
            repulsion: 300,
            edgeLength: [100, 350],
            gravity: 0.08,
            friction: 0.6,
          },
          emphasis: {
            focus: 'adjacency',
            lineStyle: { width: 3 },
          },
          edgeSymbol: ['none', 'arrow'],
          edgeSymbolSize: 8,
          label: {
            show: true,
            position: 'right',
            fontSize: 12,
            color: '#333',
          },
          lineStyle: {
            opacity: 0.7,
            width: 1.5,
          },
        },
      ],
    };

    instanceRef.current.setOption(option);

    // 节点点击事件
    if (onNodeClick) {
      instanceRef.current.off('click');
      instanceRef.current.on('click', (params: any) => {
        if (params.dataType === 'node') {
          onNodeClick(params.data as GraphNode);
        }
      });
    }

    // 响应式
    const handleResize = () => instanceRef.current?.resize();
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, [nodes, links, onNodeClick]);

  return (
    <div
      ref={chartRef}
      style={{ width: '100%', height, minHeight: 400 }}
    />
  );
}
