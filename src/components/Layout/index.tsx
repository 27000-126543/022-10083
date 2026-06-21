import { Outlet, useLocation } from 'react-router-dom'
import Sidebar from './Sidebar'
import Header from './Header'
import { cn } from '@/lib/utils'

const routeTitles: Record<string, { title: string; subtitle?: string }> = {
  '/inventory': {
    title: '库存总览',
    subtitle: '实时查看所有玻尿酸产品库存状态',
  },
  '/inbound': {
    title: '批号入库',
    subtitle: '新增产品批次入库记录',
  },
  '/outbound': {
    title: '领用出库',
    subtitle: '产品领用出库登记',
  },
  '/alert': {
    title: '效期预警',
    subtitle: '临近效期和过期产品提醒',
  },
  '/stocktake': {
    title: '盘点记录',
    subtitle: '库存盘点历史记录',
  },
  '/reports': {
    title: '报表中心',
    subtitle: '库存出入库统计分析',
  },
}

export default function Layout() {
  const location = useLocation()
  const pageInfo = routeTitles[location.pathname] ?? {
    title: '玻尿酸库存管理系统',
  }

  return (
    <div className={cn('flex h-screen w-screen overflow-hidden bg-slate-50')}>
      <Sidebar />
      <div className={cn('flex flex-1 flex-col overflow-hidden')}>
        <Header title={pageInfo.title} subtitle={pageInfo.subtitle} />
        <main className={cn('flex-1 overflow-auto p-6')}>
          <Outlet />
        </main>
      </div>
    </div>
  )
}
