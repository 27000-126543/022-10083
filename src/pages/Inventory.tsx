import { useState, useMemo } from 'react'
import {
  Package,
  DollarSign,
  Clock,
  AlertTriangle,
  Search,
  RefreshCw,
  Filter,
  ChevronDown,
} from 'lucide-react'
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts'
import StatCard from '@/components/common/StatCard'
import { useAppStore } from '@/store'
import { daysFromNow } from '@/utils/date'
import { getAlertLevel, getAlertLabel, getAlertColor } from '@/utils/alert'
import { cn } from '@/lib/utils'
import type { AlertLevel } from '@/types'

interface InventoryItem {
  id: string
  brand: string
  productName: string
  spec: string
  batchNo: string
  quantity: number
  unitPrice: number
  amount: number
  productionDate: string
  expiryDate: string
  remainingDays: number
  warehouse: string
  alertLevel: AlertLevel
}

export default function Inventory() {
  const { batches, products, alertConfig } = useAppStore()
  const [selectedBrands, setSelectedBrands] = useState<string[]>([])
  const [warehouse, setWarehouse] = useState<string>('all')
  const [searchText, setSearchText] = useState<string>('')
  const [appliedBrands, setAppliedBrands] = useState<string[]>([])
  const [appliedWarehouse, setAppliedWarehouse] = useState<string>('all')
  const [appliedSearch, setAppliedSearch] = useState<string>('')
  const [brandDropdownOpen, setBrandDropdownOpen] = useState(false)

  const brands = useMemo(() => {
    const set = new Set(products.map((p) => p.brand))
    return Array.from(set)
  }, [products])

  const productMap = useMemo(() => {
    const map = new Map()
    products.forEach((p) => map.set(p.id, p))
    return map
  }, [products])

  const inventoryList: InventoryItem[] = useMemo(() => {
    return batches.map((batch) => {
      const product = productMap.get(batch.productId)
      const remainingDays = daysFromNow(batch.expiryDate)
      const alertLevel = getAlertLevel(batch.expiryDate, alertConfig)
      return {
        id: batch.id,
        brand: product?.brand ?? '',
        productName: product?.name ?? '',
        spec: product?.spec ?? '',
        batchNo: batch.batchNo,
        quantity: batch.quantity,
        unitPrice: batch.unitPrice,
        amount: batch.quantity * batch.unitPrice,
        productionDate: batch.productionDate,
        expiryDate: batch.expiryDate,
        remainingDays,
        warehouse: batch.warehouse,
        alertLevel,
      }
    })
  }, [batches, productMap, alertConfig])

  const totalQuantity = useMemo(
    () => batches.reduce((sum, b) => sum + b.quantity, 0),
    [batches],
  )

  const totalAmount = useMemo(
    () => batches.reduce((sum, b) => sum + b.quantity * b.unitPrice, 0),
    [batches],
  )

  const nearExpiryCount = useMemo(
    () => batches.filter((b) => daysFromNow(b.expiryDate) <= 90 && daysFromNow(b.expiryDate) > 0).length,
    [batches],
  )

  const warningCount = useMemo(
    () => batches.filter((b) => daysFromNow(b.expiryDate) <= 30 && daysFromNow(b.expiryDate) > 0).length,
    [batches],
  )

  const filteredList = useMemo(() => {
    return inventoryList.filter((item) => {
      if (appliedBrands.length > 0 && !appliedBrands.includes(item.brand)) {
        return false
      }
      if (appliedWarehouse !== 'all') {
        const prefix = appliedWarehouse === 'A' ? 'A库' : 'B库'
        if (!item.warehouse.startsWith(prefix)) return false
      }
      if (appliedSearch) {
        const text = appliedSearch.toLowerCase()
        if (
          !item.batchNo.toLowerCase().includes(text) &&
          !item.productName.toLowerCase().includes(text)
        ) {
          return false
        }
      }
      return true
    })
  }, [inventoryList, appliedBrands, appliedWarehouse, appliedSearch])

  const pieData = useMemo(() => {
    const counts: Record<AlertLevel, number> = {
      normal: 0,
      level3: 0,
      level2: 0,
      level1: 0,
      expired: 0,
    }
    filteredList.forEach((item) => {
      counts[item.alertLevel]++
    })
    return [
      { name: '正常', value: counts.normal, color: '#16A34A' },
      { name: '三级预警', value: counts.level3, color: '#CA8A04' },
      { name: '二级预警', value: counts.level2, color: '#EA580C' },
      { name: '一级预警', value: counts.level1, color: '#DC2626' },
      { name: '已过期', value: counts.expired, color: '#6B7280' },
    ]
  }, [filteredList])

  const handleSearch = () => {
    setAppliedBrands(selectedBrands)
    setAppliedWarehouse(warehouse)
    setAppliedSearch(searchText)
  }

  const handleReset = () => {
    setSelectedBrands([])
    setWarehouse('all')
    setSearchText('')
    setAppliedBrands([])
    setAppliedWarehouse('all')
    setAppliedSearch('')
  }

  const toggleBrand = (brand: string) => {
    setSelectedBrands((prev) =>
      prev.includes(brand) ? prev.filter((b) => b !== brand) : [...prev, brand],
    )
  }

  const formatAmount = (num: number) => {
    return num.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-4 gap-4">
        <StatCard
          title="总库存量"
          value={totalQuantity.toLocaleString('zh-CN')}
          icon={<Package className="h-6 w-6" />}
          color="blue"
        />
        <StatCard
          title="库存总金额(¥)"
          value={formatAmount(totalAmount)}
          icon={<DollarSign className="h-6 w-6" />}
          color="green"
        />
        <StatCard
          title="近效期数量"
          value={nearExpiryCount}
          icon={<Clock className="h-6 w-6" />}
          color="orange"
        />
        <StatCard
          title="预警批次数量"
          value={warningCount}
          icon={<AlertTriangle className="h-6 w-6" />}
          color="red"
        />
      </div>

      <div className="card p-5">
        <div className="flex items-center gap-2 mb-4">
          <Filter className="h-4 w-4 text-slate-500" />
          <span className="text-sm font-medium text-slate-700">筛选条件</span>
        </div>
        <div className="grid grid-cols-4 gap-4">
          <div className="relative">
            <label className="label">品牌</label>
            <button
              type="button"
              onClick={() => setBrandDropdownOpen(!brandDropdownOpen)}
              className="select text-left flex items-center justify-between"
            >
              <span className={selectedBrands.length > 0 ? 'text-slate-900' : 'text-slate-400'}>
                {selectedBrands.length > 0 ? `已选 ${selectedBrands.length} 个` : '请选择品牌'}
              </span>
              <ChevronDown className="h-4 w-4 text-slate-400" />
            </button>
            {brandDropdownOpen && (
              <div className="absolute z-10 mt-1 w-full max-h-60 overflow-y-auto bg-white border border-slate-200 rounded-lg shadow-lg">
                {brands.map((brand) => (
                  <label
                    key={brand}
                    className="flex items-center gap-2 px-3 py-2 hover:bg-slate-50 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={selectedBrands.includes(brand)}
                      onChange={() => toggleBrand(brand)}
                      className="h-4 w-4 text-primary-600 rounded border-slate-300 focus:ring-primary-500"
                    />
                    <span className="text-sm text-slate-700">{brand}</span>
                  </label>
                ))}
              </div>
            )}
          </div>
          <div>
            <label className="label">仓库</label>
            <select
              value={warehouse}
              onChange={(e) => setWarehouse(e.target.value)}
              className="select"
            >
              <option value="all">全部</option>
              <option value="A">A仓</option>
              <option value="B">B仓</option>
            </select>
          </div>
          <div>
            <label className="label">搜索</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="按批号/产品名搜索"
                className="input pl-9"
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              />
            </div>
          </div>
          <div className="flex items-end gap-2">
            <button onClick={handleSearch} className="btn-primary flex-1">
              <Search className="h-4 w-4" />
              查询
            </button>
            <button onClick={handleReset} className="btn-secondary flex-1">
              <RefreshCw className="h-4 w-4" />
              重置
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-10 gap-6">
        <div className="col-span-7 card overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100">
            <h3 className="text-base font-semibold text-slate-800">库存列表</h3>
            <p className="text-sm text-slate-500 mt-0.5">共 {filteredList.length} 条记录</p>
          </div>
          <div className="overflow-x-auto scrollbar-thin max-h-[600px]">
            <table className="data-table">
              <thead className="sticky top-0">
                <tr>
                  <th>品牌</th>
                  <th>产品名称</th>
                  <th>规格</th>
                  <th>批号</th>
                  <th className="text-right">数量</th>
                  <th className="text-right">单价(¥)</th>
                  <th className="text-right">金额(¥)</th>
                  <th>生产日期</th>
                  <th>有效期</th>
                  <th className="text-right">剩余天数</th>
                  <th>仓库</th>
                  <th>效期状态</th>
                </tr>
              </thead>
              <tbody>
                {filteredList.map((item) => (
                  <tr key={item.id}>
                    <td className="text-slate-600">{item.brand}</td>
                    <td className="font-medium text-slate-900">{item.productName}</td>
                    <td className="text-slate-600">{item.spec}</td>
                    <td className="font-mono text-xs text-slate-700">{item.batchNo}</td>
                    <td className="text-right font-medium text-slate-900">{item.quantity}</td>
                    <td className="text-right text-slate-700">{formatAmount(item.unitPrice)}</td>
                    <td className="text-right font-medium text-slate-900">{formatAmount(item.amount)}</td>
                    <td className="text-slate-600">{item.productionDate}</td>
                    <td className="text-slate-600">{item.expiryDate}</td>
                    <td
                      className={cn(
                        'text-right font-medium',
                        item.remainingDays <= 30 && item.remainingDays > 0
                          ? 'text-red-600 animate-breathe'
                          : item.remainingDays < 0
                            ? 'text-gray-500'
                            : item.remainingDays <= 60
                              ? 'text-orange-600'
                              : item.remainingDays <= 90
                                ? 'text-yellow-600'
                                : 'text-green-600',
                      )}
                    >
                      {item.remainingDays < 0
                        ? `已过期 ${Math.abs(item.remainingDays)}天`
                        : `${item.remainingDays}天`}
                    </td>
                    <td className="text-slate-600">{item.warehouse}</td>
                    <td>
                      <span className={cn('badge', getAlertColor(item.alertLevel))}>
                        {getAlertLabel(item.alertLevel)}
                      </span>
                    </td>
                  </tr>
                ))}
                {filteredList.length === 0 && (
                  <tr>
                    <td colSpan={12} className="py-12 text-center text-slate-400">
                      暂无库存数据
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="col-span-3 card p-5">
          <h3 className="text-base font-semibold text-slate-800 mb-1">效期分布</h3>
          <p className="text-sm text-slate-500 mb-4">各效期状态批次数量统计</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={2}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: number, name: string) => [`${value} 个批次`, name]}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-1 gap-2 mt-4">
            {pieData.map((item) => (
              <div key={item.name} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span
                    className="inline-block w-3 h-3 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="text-sm text-slate-700">{item.name}</span>
                </div>
                <span className="text-sm font-medium text-slate-900">{item.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
