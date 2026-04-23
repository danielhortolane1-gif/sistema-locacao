'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useForm, useFieldArray } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'

const contratoSchema = z.object({
  cliente_id: z.string().min(1, 'Selecione um cliente'),
  data_saida: z.string().min(1, 'Data de saída é obrigatória'),
  data_devolucao: z.string().min(1, 'Data de devolução é obrigatória'),
  equipamentos: z.array(z.object({
    equipamento_id: z.string().min(1, 'Selecione um equipamento'),
    quantidade: z.number().min(1, 'Quantidade deve ser maior que 0')
  })).min(1, 'Adicione pelo menos um equipamento')
})

type ContratoFormData = z.infer<typeof contratoSchema>

type Equipamento = {
  id: string
  nome: string
  valor_diario: number
  quantidade_total: number
}

type Cliente = {
  id: string
  nome: string
  cpf_cnpj: string
}

type Contrato = {
  id: string
  clientes: Cliente
  data_saida: string
  data_devolucao: string
  valor_total: number
  status: string
  created_at: string
  contrato_equipamentos: {
    quantidade: number
    equipamentos: Equipamento
  }[]
}

export default function Contratos() {
  const [contratos, setContratos] = useState<Contrato[]>([])
  const [equipamentos, setEquipamentos] = useState<Equipamento[]>([])
  const [clientes, setClientes] = useState<Cliente[]>([])
  const [mostrarForm, setMostrarForm] = useState(false)
  const [loading, setLoading] = useState(true)
  const [valorTotal, setValorTotal] = useState(0)

  const { register, handleSubmit, reset, control, watch, formState: { errors } } = useForm<ContratoFormData>({
    resolver: zodResolver(contratoSchema),
    defaultValues: {
      equipamentos: [{ equipamento_id: '', quantidade: 1 }]
    }
  })

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'equipamentos'
  })

  const equipamentosSelecionados = watch('equipamentos')
  const dataSaida = watch('data_saida')
  const dataDevolucao = watch('data_devolucao')

  useEffect(() => {
    carregarDados()
  }, [])

  useEffect(() => {
    calcularTotal()
  }, [equipamentosSelecionados, dataSaida, dataDevolucao])

  async function carregarDados() {
    await Promise.all([
      carregarContratos(),
      carregarEquipamentos(),
      carregarClientes()
    ])
    setLoading(false)
  }

  async function carregarContratos() {
    const { data } = await supabase
      .from('contratos')
      .select(`
        *,
        clientes (*),
        contrato_equipamentos (
          quantidade,
          equipamentos (*)
        )
      `)
      .order('created_at', { ascending: false })
    
    setContratos(data || [])
  }

  async function carregarEquipamentos() {
    const { data } = await supabase
      .from('equipamentos')
      .select('*')
      .order('nome')
    
    setEquipamentos(data || [])
  }

  async function carregarClientes() {
    const { data } = await supabase
      .from('clientes')
      .select('*')
      .order('nome')
    
    setClientes(data || [])
  }

  function calcularTotal() {
    if (!dataSaida || !dataDevolucao) {
      setValorTotal(0)
      return
    }

    const saida = new Date(dataSaida)
    const devolucao = new Date(dataDevolucao)
    const dias = Math.ceil((devolucao.getTime() - saida.getTime()) / (1000 * 3600 * 24))
    
    if (dias <= 0) {
      setValorTotal(0)
      return
    }

    let total = 0
    equipamentosSelecionados.forEach(item => {
      const equip = equipamentos.find(e => e.id === item.equipamento_id)
      if (equip && item.quantidade) {
        total += equip.valor_diario * item.quantidade * dias
      }
    })
    
    setValorTotal(total)
  }

  async function onSubmit(data: ContratoFormData) {
    // Validar datas
    const saida = new Date(data.data_saida)
    const devolucao = new Date(data.data_devolucao)
    
    if (devolucao <= saida) {
      alert('Data de devolução deve ser maior que data de saída!')
      return
    }

    // Calcular dias
    const dias = Math.ceil((devolucao.getTime() - saida.getTime()) / (1000 * 3600 * 24))

    // Criar contrato
    const { data: contrato, error: contratoError } = await supabase
      .from('contratos')
      .insert([{
        cliente_id: data.cliente_id,
        data_saida: data.data_saida,
        data_devolucao: data.data_devolucao,
        valor_total: valorTotal,
        status: 'ativo'
      }])
      .select()
      .single()

    if (contratoError) {
      alert('Erro ao criar contrato: ' + contratoError.message)
      return
    }

    // Adicionar equipamentos ao contrato
    const contratoEquipamentos = data.equipamentos.map(item => ({
      contrato_id: contrato.id,
      equipamento_id: item.equipamento_id,
      quantidade: item.quantidade
    }))

    const { error: equipError } = await supabase
      .from('contrato_equipamentos')
      .insert(contratoEquipamentos)

    if (equipError) {
      alert('Erro ao adicionar equipamentos: ' + equipError.message)
    } else {
      alert(`Contrato criado com sucesso! Valor total: R$ ${valorTotal.toFixed(2)}`)
      reset()
      setMostrarForm(false)
      carregarContratos()
    }
  }

  async function finalizarContrato(id: string) {
    if (confirm('Finalizar este contrato?')) {
      const { error } = await supabase
        .from('contratos')
        .update({ status: 'finalizado' })
        .eq('id', id)
      
      if (error) {
        alert('Erro ao finalizar: ' + error.message)
      } else {
        carregarContratos()
      }
    }
  }

  function getQuantidadeDisponivel(equipamentoId: string) {
    const equip = equipamentos.find(e => e.id === equipamentoId)
    if (!equip) return 0

    // Calcular quantidade já locada em contratos ativos
    let locada = 0
    contratos.forEach(contrato => {
      if (contrato.status === 'ativo') {
        const item = contrato.contrato_equipamentos?.find(
          ce => ce.equipamentos.id === equipamentoId
        )
        if (item) locada += item.quantidade
      }
    })

    return equip.quantidade_total - locada
  }

  if (loading) return <div className="text-center py-10">Carregando...</div>

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Contratos de Locação</h1>
        <button
          onClick={() => {
            reset()
            setValorTotal(0)
            setMostrarForm(!mostrarForm)
          }}
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
        >
          {mostrarForm ? 'Cancelar' : '+ Novo Contrato'}
        </button>
      </div>

      {mostrarForm && (
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <h2 className="text-xl font-semibold mb-4">Novo Contrato</h2>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div>
              <label className="block text-sm font-medium mb-1">Cliente *</label>
              <select {...register('cliente_id')} className="w-full border rounded px-3 py-2">
                <option value="">Selecione um cliente</option>
                {clientes.map(cliente => (
                  <option key={cliente.id} value={cliente.id}>
                    {cliente.nome} - {cliente.cpf_cnpj}
                  </option>
                ))}
              </select>
              {errors.cliente_id && <p className="text-red-500 text-sm mt-1">{errors.cliente_id.message}</p>}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Data de Saída *</label>
                <input type="date" {...register('data_saida')} className="w-full border rounded px-3 py-2" />
                {errors.data_saida && <p className="text-red-500 text-sm mt-1">{errors.data_saida.message}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Data de Devolução *</label>
                <input type="date" {...register('data_devolucao')} className="w-full border rounded px-3 py-2" />
                {errors.data_devolucao && <p className="text-red-500 text-sm mt-1">{errors.data_devolucao.message}</p>}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-3">Equipamentos *</label>
              {fields.map((field, index) => (
                <div key={field.id} className="flex gap-4 mb-3">
                  <select
                    {...register(`equipamentos.${index}.equipamento_id`)}
                    className="flex-1 border rounded px-3 py-2"
                  >
                    <option value="">Selecione um equipamento</option>
                    {equipamentos.map(equip => {
                      const disponivel = getQuantidadeDisponivel(equip.id)
                      return (
                        <option key={equip.id} value={equip.id} disabled={disponivel <= 0}>
                          {equip.nome} - R$ {equip.valor_diario.toFixed(2)}/dia (disp: {disponivel})
                        </option>
                      )
                    })}
                  </select>
                  <input
                    type="number"
                    {...register(`equipamentos.${index}.quantidade`, { valueAsNumber: true })}
                    className="w-24 border rounded px-3 py-2"
                    placeholder="Qtd"
                    min="1"
                  />
                  <button type="button" onClick={() => remove(index)} className="bg-red-500 text-white px-3 rounded">
                    Remover
                  </button>
                </div>
              ))}
              <button type="button" onClick={() => append({ equipamento_id: '', quantidade: 1 })} className="bg-gray-500 text-white px-4 py-2 rounded">
                + Adicionar Equipamento
              </button>
              {errors.equipamentos && <p className="text-red-500 text-sm mt-1">{errors.equipamentos.message}</p>}
            </div>

            <div className="bg-gray-100 p-4 rounded">
              <p className="text-lg font-semibold">Valor Total: R$ {valorTotal.toFixed(2)}</p>
              <p className="text-sm text-gray-600">*Calculado automaticamente baseado nos dias e equipamentos</p>
            </div>

            <button type="submit" className="bg-green-600 text-white px-6 py-2 rounded hover:bg-green-700">
              Criar Contrato
            </button>
          </form>
        </div>
      )}

      <div className="space-y-4">
        {contratos.map(contrato => (
          <div key={contrato.id} className="bg-white rounded-lg shadow-md p-6">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-xl font-semibold">Contrato #{contrato.id.slice(0, 8)}</h3>
                <p className="text-gray-600">Cliente: {contrato.clientes?.nome}</p>
              </div>
              <div className="text-right">
                <span className={`px-3 py-1 rounded-full text-sm ${contrato.status === 'ativo' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                  {contrato.status === 'ativo' ? 'Ativo' : 'Finalizado'}
                </span>
                {contrato.status === 'ativo' && (
                  <button onClick={() => finalizarContrato(contrato.id)} className="ml-2 bg-orange-500 text-white px-3 py-1 rounded text-sm">
                    Finalizar
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <p className="text-sm text-gray-500">Data de Saída</p>
                <p className="font-medium">{new Date(contrato.data_saida).toLocaleDateString('pt-BR')}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Data de Devolução</p>
                <p className="font-medium">{new Date(contrato.data_devolucao).toLocaleDateString('pt-BR')}</p>
              </div>
            </div>

            <div className="mb-4">
              <p className="text-sm text-gray-500 mb-2">Equipamentos:</p>
              {contrato.contrato_equipamentos?.map((item, idx) => (
                <div key={idx} className="flex justify-between">
                  <span>{item.equipamentos?.nome} x {item.quantidade}</span>
                  <span>R$ {(item.equipamentos?.valor_diario * item.quantidade).toFixed(2)}/dia</span>
                </div>
              ))}
            </div>

            <div className="border-t pt-4">
              <div className="flex justify-between">
                <span className="font-semibold">Valor Total:</span>
                <span className="text-xl font-bold text-blue-600">R$ {contrato.valor_total.toFixed(2)}</span>
              </div>
            </div>
          </div>
        ))}

        {contratos.length === 0 && (
          <div className="text-center py-10 text-gray-500">
            Nenhum contrato cadastrado ainda.
          </div>
        )}
      </div>
    </div>
  )
}