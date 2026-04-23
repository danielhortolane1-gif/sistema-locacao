'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'

// Schema de validação
const equipamentoSchema = z.object({
  nome: z.string().min(3, 'Nome deve ter pelo menos 3 caracteres'),
  descricao: z.string().optional(),
  quantidade_total: z.number().min(1, 'Quantidade deve ser maior que 0'),
  valor_diario: z.number().min(0.01, 'Valor diário deve ser maior que 0')
})

type EquipamentoFormData = z.infer<typeof equipamentoSchema>
type Equipamento = EquipamentoFormData & { id: string; created_at: string }

export default function Equipamentos() {
  const [equipamentos, setEquipamentos] = useState<Equipamento[]>([])
  const [mostrarForm, setMostrarForm] = useState(false)
  const [loading, setLoading] = useState(true)

  const { register, handleSubmit, reset, formState: { errors } } = useForm<EquipamentoFormData>({
    resolver: zodResolver(equipamentoSchema)
  })

  useEffect(() => {
    carregarEquipamentos()
  }, [])

  async function carregarEquipamentos() {
    const { data } = await supabase
      .from('equipamentos')
      .select('*')
      .order('created_at', { ascending: false })
    
    setEquipamentos(data || [])
    setLoading(false)
  }

  async function onSubmit(data: EquipamentoFormData) {
    const { error } = await supabase
      .from('equipamentos')
      .insert([data])
    
    if (error) {
      alert('Erro ao cadastrar: ' + error.message)
    } else {
      alert('Equipamento cadastrado com sucesso!')
      reset()
      setMostrarForm(false)
      carregarEquipamentos()
    }
  }

  async function deletarEquipamento(id: string) {
    if (confirm('Tem certeza que deseja deletar este equipamento?')) {
      const { error } = await supabase
        .from('equipamentos')
        .delete()
        .eq('id', id)
      
      if (error) {
        alert('Erro ao deletar: ' + error.message)
      } else {
        carregarEquipamentos()
      }
    }
  }

  if (loading) return <div className="text-center py-10">Carregando...</div>

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Equipamentos</h1>
        <button
          onClick={() => setMostrarForm(!mostrarForm)}
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
        >
          {mostrarForm ? 'Cancelar' : '+ Novo Equipamento'}
        </button>
      </div>

      {mostrarForm && (
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <h2 className="text-xl font-semibold mb-4">Novo Equipamento</h2>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Nome*</label>
              <input
                {...register('nome')}
                className="w-full border rounded px-3 py-2"
                placeholder="Ex: Betoneira 400L"
              />
              {errors.nome && <p className="text-red-500 text-sm mt-1">{errors.nome.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Descrição</label>
              <textarea
                {...register('descricao')}
                className="w-full border rounded px-3 py-2"
                rows={3}
                placeholder="Descrição detalhada do equipamento"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Quantidade Total*</label>
              <input
                type="number"
                {...register('quantidade_total', { valueAsNumber: true })}
                className="w-full border rounded px-3 py-2"
                placeholder="Quantidade disponível"
              />
              {errors.quantidade_total && <p className="text-red-500 text-sm mt-1">{errors.quantidade_total.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Valor Diário (R$)*</label>
              <input
                type="number"
                step="0.01"
                {...register('valor_diario', { valueAsNumber: true })}
                className="w-full border rounded px-3 py-2"
                placeholder="0.00"
              />
              {errors.valor_diario && <p className="text-red-500 text-sm mt-1">{errors.valor_diario.message}</p>}
            </div>

            <button type="submit" className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700">
              Salvar Equipamento
            </button>
          </form>
        </div>
      )}

      <div className="bg-white rounded-lg shadow-md overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Nome</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Descrição</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Quantidade</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Valor Diário</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {equipamentos.map(equip => (
              <tr key={equip.id}>
                <td className="px-6 py-4">{equip.nome}</td>
                <td className="px-6 py-4">{equip.descricao || '-'}</td>
                <td className="px-6 py-4">{equip.quantidade_total}</td>
                <td className="px-6 py-4">R$ {equip.valor_diario.toFixed(2)}</td>
                <td className="px-6 py-4">
                  <button
                    onClick={() => deletarEquipamento(equip.id)}
                    className="text-red-600 hover:text-red-900"
                  >
                    Deletar
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {equipamentos.length === 0 && (
        <div className="text-center py-10 text-gray-500">
          Nenhum equipamento cadastrado ainda. Clique em "+ Novo Equipamento" para começar!
        </div>
      )}
    </div>
  )
}