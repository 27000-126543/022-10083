import { useState, useMemo, useRef } from 'react'
import {
  ScanLine,
  Upload,
  RotateCcw,
  CheckCircle,
  Calendar,
  Filter,
  FileText,
} from 'lucide-react'
import { useAppStore } from '@/store'
import { formatDateTime } from '@/utils/date'
import type { Batch, InboundRecord } from '@/types'

interface FormData {
  productId: string
  batchNo: string
  supplierId: string
  warehouse: string
  productionDate: string
  expiryDate: string
  quantity: string
  unitPrice: string
  remark: string
}

const initialFormData: FormData = {
  productId: '',
  batchNo: '',
  supplierId: '',
  warehouse: '',
  productionDate: '',
  expiryDate: '',
  quantity: '',
  unitPrice: '',
  remark: '',
}

export default function Inbound() {
  const { products, suppliers, inboundRecords, batches, currentUser, addBatch } = useAppStore()
  const [formData, setFormData] = useState<FormData>(initialFormData)
  const [scanCode, setScanCode] = useState('')
  const [fileName, setFileName] = useState('')
  const [dateFilter, setDateFilter] = useState('')
  const [showSuccess, setShowSuccess] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const selectedProduct = useMemo(
    () => products.find((p) => p.id === formData.productId),
    [products, formData.productId],
  )

  const batchMap = useMemo(() => {
    const map = new Map<string, typeof batches[0]>()
    batches.forEach((b) => map.set(b.id, b))
    return map
  }, [batches])

  const productMap = useMemo(() => {
    const map = new Map<string, typeof products[0]>()
    products.forEach((p) => map.set(p.id, p))
    return map
  }, [products])

  const supplierMap = useMemo(() => {
    const map = new Map<string, typeof suppliers[0]>()
    suppliers.forEach((s) => map.set(s.id, s))
    return map
  }, [suppliers])

  const inboundList = useMemo(() => {
    const list = inboundRecords
      .map((record) => {
        const batch = batchMap.get(record.batchId)
        const product = batch ? productMap.get(batch.productId) : undefined
        const supplier = batch ? supplierMap.get(batch.supplierId) : undefined
        return {
          id: record.id,
          createdAt: record.createdAt,
          productName: product?.name ?? '',
          spec: product?.spec ?? '',
          batchNo: batch?.batchNo ?? '',
          quantity: record.quantity,
          unitPrice: batch?.unitPrice ?? 0,
          supplierName: supplier?.name ?? '',
          warehouse: batch?.warehouse ?? '',
          operator: record.operator,
          remark: record.remark ?? '',
        }
      })
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))

    if (dateFilter) {
      return list.filter((item) => item.createdAt.startsWith(dateFilter))
    }
    return list
  }, [inboundRecords, batchMap, productMap, supplierMap, dateFilter])

  const handleInputChange = (field: keyof FormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const handleScan = () => {
    if (!scanCode.trim()) return
    const matchedProduct = products.find((p) => p.id === scanCode.trim())
    if (matchedProduct) {
      setFormData((prev) => ({ ...prev, productId: matchedProduct.id }))
    }
    setScanCode('')
  }

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        alert('文件大小不能超过 10MB')
        return
      }
      const allowedTypes = ['image/jpeg', 'image/png', 'application/pdf']
      if (!allowedTypes.includes(file.type)) {
        alert('只支持 jpg/png/pdf 格式')
        return
      }
      setFileName(file.name)
    }
  }

  const validateForm = (): boolean => {
    if (!formData.productId) {
      alert('请选择产品名称')
      return false
    }
    if (!formData.batchNo.trim()) {
      alert('请输入批号')
      return false
    }
    if (!formData.supplierId) {
      alert('请选择供应商')
      return false
    }
    if (!formData.warehouse) {
      alert('请选择仓库')
      return false
    }
    if (!formData.productionDate) {
      alert('请选择生产日期')
      return false
    }
    if (!formData.expiryDate) {
      alert('请选择有效期')
      return false
    }
    if (formData.expiryDate <= formData.productionDate) {
      alert('有效期必须晚于生产日期')
      return false
    }
    const qty = parseInt(formData.quantity)
    if (!qty || qty < 1) {
      alert('请输入有效的入库数量（最小为1）')
      return false
    }
    const price = parseFloat(formData.unitPrice)
    if (!price || price <= 0) {
      alert('请输入有效的单价')
      return false
    }
    return true
  }

  const handleSubmit = () => {
    if (!validateForm()) return

    const batchId = `B${Date.now()}`
    const inboundId = `IR${Date.now()}`
    const now = formatDateTime(new Date())

    const newBatch: Batch = {
      id: batchId,
      productId: formData.productId,
      batchNo: formData.batchNo.trim(),
      productionDate: formData.productionDate,
      expiryDate: formData.expiryDate,
      quantity: parseInt(formData.quantity),
      unitPrice: parseFloat(formData.unitPrice),
      supplierId: formData.supplierId,
      warehouse: formData.warehouse,
      coldChainCert: fileName || undefined,
      createdAt: now,
    }

    const newInboundRecord: InboundRecord = {
      id: inboundId,
      batchId,
      quantity: parseInt(formData.quantity),
      operator: currentUser.name,
      createdAt: now,
      remark: formData.remark.trim() || undefined,
    }

    addBatch(newBatch, newInboundRecord)

    setShowSuccess(true)
    setTimeout(() => setShowSuccess(false), 2500)
    handleReset()
  }

  const handleReset = () => {
    setFormData(initialFormData)
    setFileName('')
    setScanCode('')
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const formatAmount = (num: number) => {
    return num.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  }

  return (
    <div className="space-y-6">
      {showSuccess && (
        <div className="fixed top-6 right-6 z-50 animate-fade-in-up">
          <div className="flex items-center gap-2 bg-green-50 border border-green-200 px-5 py-3 rounded-lg shadow-lg">
            <CheckCircle className="h-5 w-5 text-green-600" />
            <span className="text-sm font-medium text-green-800">入库成功！</span>
          </div>
        </div>
      )}

      <div className="card p-5">
        <h3 className="text-base font-semibold text-slate-800 mb-1">扫码录入</h3>
        <p className="text-sm text-slate-500 mb-4">支持扫码枪扫描或手动输入产品条码</p>
        <div className="flex gap-3">
          <div className="relative flex-1">
            <ScanLine className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
            <input
              type="text"
              value={scanCode}
              onChange={(e) => setScanCode(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleScan()}
              placeholder="请扫描或输入产品条码..."
              className="input h-14 pl-12 text-lg"
            />
          </div>
          <button onClick={handleScan} className="btn-primary px-8 h-14">
            <ScanLine className="h-5 w-5" />
            <span className="text-base">扫码</span>
          </button>
        </div>
      </div>

      <div className="card p-5">
        <h3 className="text-base font-semibold text-slate-800 mb-1">入库信息</h3>
        <p className="text-sm text-slate-500 mb-5">请填写完整的入库信息，带 * 为必填项</p>

        <div className="grid grid-cols-2 gap-x-8 gap-y-4">
          <div>
            <label className="label label-required">产品名称</label>
            <select
              value={formData.productId}
              onChange={(e) => handleInputChange('productId', e.target.value)}
              className="select"
            >
              <option value="">请选择产品</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.brand} - {p.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">规格</label>
            <input
              type="text"
              value={selectedProduct?.spec ?? ''}
              readOnly
              className="input bg-slate-50 text-slate-600"
              placeholder="请先选择产品"
            />
          </div>

          <div>
            <label className="label label-required">批号</label>
            <input
              type="text"
              value={formData.batchNo}
              onChange={(e) => handleInputChange('batchNo', e.target.value)}
              placeholder="请输入批号"
              className="input"
            />
          </div>
          <div>
            <label className="label label-required">供应商</label>
            <select
              value={formData.supplierId}
              onChange={(e) => handleInputChange('supplierId', e.target.value)}
              className="select"
            >
              <option value="">请选择供应商</option>
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="label label-required">仓库</label>
            <select
              value={formData.warehouse}
              onChange={(e) => handleInputChange('warehouse', e.target.value)}
              className="select"
            >
              <option value="">请选择仓库</option>
              <option value="A库-冷藏区">A仓</option>
              <option value="B库-冷藏区">B仓</option>
            </select>
          </div>
          <div>
            <label className="label label-required">生产日期</label>
            <input
              type="date"
              value={formData.productionDate}
              onChange={(e) => handleInputChange('productionDate', e.target.value)}
              className="input"
            />
          </div>

          <div>
            <label className="label label-required">有效期</label>
            <input
              type="date"
              value={formData.expiryDate}
              onChange={(e) => handleInputChange('expiryDate', e.target.value)}
              className="input"
            />
          </div>
          <div>
            <label className="label label-required">入库数量</label>
            <input
              type="number"
              min={1}
              value={formData.quantity}
              onChange={(e) => handleInputChange('quantity', e.target.value)}
              placeholder="请输入入库数量"
              className="input"
            />
          </div>

          <div>
            <label className="label label-required">单价(¥)</label>
            <input
              type="number"
              step="0.01"
              value={formData.unitPrice}
              onChange={(e) => handleInputChange('unitPrice', e.target.value)}
              placeholder="请输入单价"
              className="input"
            />
          </div>
          <div>
            <label className="label">冷链凭证</label>
            <input
              ref={fileInputRef}
              type="file"
              accept=".jpg,.jpeg,.png,.pdf"
              onChange={handleFileUpload}
              className="hidden"
            />
            <div
              onClick={() => fileInputRef.current?.click()}
              className="h-[42px] border-2 border-dashed border-slate-300 rounded-lg flex items-center justify-center gap-2 cursor-pointer hover:border-primary-400 hover:bg-primary-50/30 transition-colors"
            >
              <Upload className="h-4 w-4 text-slate-400" />
              <span className={fileName ? 'text-sm text-slate-700' : 'text-sm text-slate-400'}>
                {fileName || '点击上传冷链运输凭证'}
              </span>
              <span className="text-xs text-slate-400">(支持 jpg/png/pdf，max 10MB)</span>
            </div>
          </div>
        </div>

        <div className="mt-4">
          <label className="label">备注</label>
          <textarea
            value={formData.remark}
            onChange={(e) => handleInputChange('remark', e.target.value)}
            rows={3}
            placeholder="请输入备注信息（选填）"
            className="input resize-none"
          />
        </div>

        <div className="flex justify-end gap-3 mt-6 pt-5 border-t border-slate-100">
          <button onClick={handleReset} className="btn-secondary">
            <RotateCcw className="h-4 w-4" />
            重置
          </button>
          <button onClick={handleSubmit} className="btn-primary">
            <CheckCircle className="h-4 w-4" />
            确认入库
          </button>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-slate-500" />
            <h3 className="text-base font-semibold text-slate-800">历史入库记录</h3>
            <span className="text-sm text-slate-500">共 {inboundList.length} 条记录</span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-slate-400" />
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="input w-44"
            />
            {dateFilter && (
              <button
                onClick={() => setDateFilter('')}
                className="btn-ghost text-sm"
              >
                清除
              </button>
            )}
          </div>
        </div>
        <div className="overflow-x-auto scrollbar-thin max-h-[500px]">
          <table className="data-table">
            <thead className="sticky top-0">
              <tr>
                <th>入库时间</th>
                <th>产品名称</th>
                <th>规格</th>
                <th>批号</th>
                <th className="text-right">数量</th>
                <th className="text-right">单价(¥)</th>
                <th>供应商</th>
                <th>仓库</th>
                <th>操作人</th>
                <th>备注</th>
              </tr>
            </thead>
            <tbody>
              {inboundList.map((item) => (
                <tr key={item.id}>
                  <td className="text-slate-600 whitespace-nowrap">{item.createdAt}</td>
                  <td className="font-medium text-slate-900">{item.productName}</td>
                  <td className="text-slate-600">{item.spec}</td>
                  <td className="font-mono text-xs text-slate-700">{item.batchNo}</td>
                  <td className="text-right font-medium text-slate-900">{item.quantity}</td>
                  <td className="text-right text-slate-700">{formatAmount(item.unitPrice)}</td>
                  <td className="text-slate-600 max-w-[200px] truncate" title={item.supplierName}>
                    {item.supplierName}
                  </td>
                  <td className="text-slate-600">{item.warehouse}</td>
                  <td className="text-slate-600">{item.operator}</td>
                  <td className="text-slate-500 max-w-[150px] truncate" title={item.remark}>
                    {item.remark || '-'}
                  </td>
                </tr>
              ))}
              {inboundList.length === 0 && (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-slate-400">
                    暂无入库记录
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
