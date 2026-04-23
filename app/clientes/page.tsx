'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'

const clienteSchema = z.object({
  nome: z.string().min(3, 'Nome deve ter pelo menos 3 caracteres'),
  telefone: z.string().min(10, 'Telefone inválido'),
  cpf_cnpj: z.string().min(11, 'CPF/CNPJ inválido')
})

type ClienteFormData = z.infer<typeof clienteSchema>
type Cliente = ClienteFormData & { id: string; created_at: string }

export default function Clientes() {
  const [clientes, setClientes] = useState<Cliente[]>([])
  const [mostrarForm, setMostrarForm] = useState(false)
  const [loading, setLoading] = useState(true)

  const { register, handleSubmit, reset, formState: { errors } } = useForm<ClienteFormData>({
    resolver: zodResolver(clienteSchema)
  })

  useEffect(() => {
    carregarClientes()
  }, [])

  async function carregarClientes() {
    const { data } = await supabase
      .from('clientes')
      .select('*')
      .order('created_at', { ascending: false })
    
    setClientes(data || [])
    setLoading(false)
  }

  async function onSubmit(data: ClienteFormData) {
    const { error } = await supabase
      .from('clientes')
      .insert([data])
    
    if (error) {
      alert('Erro ao cadastrar: ' + error.message)
    } else {
      alert('Cliente cadastrado com sucesso!')
      reset()
      setMostrarForm(false)
      carregarClientes()
    }
  }

  async function deletarCliente(id: string) {
    if (confirm('Tem certeza que deseja deletar este cliente?')) {
      const { error } = await supabase
        .from('clientes')
        .delete()
        .eq('id', id)
      
      if (error) {
        alert('Erro ao deletar: ' + error.message)
      } else {
        carregarClientes()
      }
    }
  }

  if (loading) return <div className="text-center py-10">Carregando...</div>

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Clientes</h1>
        <button
          onClick={() => setMostrarForm(!mostrarForm)}
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
        >
          {mostrarForm ? 'Cancelar' : '+ Novo Cliente'}
        </button>
      </div>

      {mostrarForm && (
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <h2 className="text-xl font-semibold mb-4">Novo Cliente</h2>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Nome*</label>
              <input
                {...register('nome')}
                className="w-full border rounded px-3 py-2"
                placeholder="Nome completo"
              />
              {errors.nome && <p className="text-red-500 text-sm mt-1">{errors.nome.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Telefone*</label>
              <input
                {...register('telefone')}
                className="w-full border rounded px-3 py-2"
                placeholder="(00) 00000-0000"
              />
              {errors.telefone && <p className="text-red-500 text-sm mt-1">{errors.telefone.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">CPF/CNPJ*</label>
              <input
                {...register('cpf_cnpj')}
                className="w-full border rounded px-3 py-2"
                placeholder="000.000.000-00"
              />
              {errors.cpf_cnpj && <p className="text-red-500 text-sm mt-1">{errors.cpf_cnpj.message}</p>}
            </div>

            <button type="submit" className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700">
              Salvar Cliente
            </button>
          </form>
        </div>
      )}

      <div className="bg-white rounded-lg shadow-md overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Nome</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Telefone</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">CPF/CNPJ</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {clientes.map(cliente => (
              <tr key={cliente.id}>
                <td className="px-6 py-4">{cliente.nome}</td>
                <td className="px-6 py-4">{cliente.telefone}</td>
                <td className="px-6 py-4">{cliente.cpf_cnpj}</td>
                <td className="px-6 py-4">
                  <button
                    onClick={() => deletarCliente(cliente.id)}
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

      {clientes.length === 0 && (
        <div className="text-center py-10 text-gray-500">
          Nenhum cliente cadastrado ainda. Clique em "+ Novo Cliente" para começar!
        </div>
      )}
    </div>
  )
}