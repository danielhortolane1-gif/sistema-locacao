'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import Link from 'next/link'

export default function Home() {
  const [stats, setStats] = useState({
    equipamentos: 0,
    clientes: 0,
    contratosAtivos: 0
  })

  useEffect(() => {
    carregarStats()
  }, [])

  async function carregarStats() {
    // Contar equipamentos
    const { count: equipCount } = await supabase
      .from('equipamentos')
      .select('*', { count: 'exact', head: true })
    
    // Contar clientes
    const { count: clientesCount } = await supabase
      .from('clientes')
      .select('*', { count: 'exact', head: true })
    
    // Contar contratos ativos
    const { count: contratosCount } = await supabase
      .from('contratos')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'ativo')

    setStats({
      equipamentos: equipCount || 0,
      clientes: clientesCount || 0,
      contratosAtivos: contratosCount || 0
    })
  }

  return (
    <div>
      <h1 className="text-3xl font-bold mb-8">Bem-vindo ao Sistema de Locações</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-lg font-semibold text-gray-600">Equipamentos</h3>
          <p className="text-3xl font-bold mt-2">{stats.equipamentos}</p>
          <Link href="/equipamentos" className="text-blue-600 text-sm mt-2 inline-block">
            Ver todos →
          </Link>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-lg font-semibold text-gray-600">Clientes</h3>
          <p className="text-3xl font-bold mt-2">{stats.clientes}</p>
          <Link href="/clientes" className="text-blue-600 text-sm mt-2 inline-block">
            Ver todos →
          </Link>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-lg font-semibold text-gray-600">Contratos Ativos</h3>
          <p className="text-3xl font-bold mt-2 text-green-600">{stats.contratosAtivos}</p>
          <Link href="/contratos" className="text-blue-600 text-sm mt-2 inline-block">
            Ver todos →
          </Link>
        </div>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
        <h2 className="text-xl font-semibold mb-4">🚀 Comece agora!</h2>
        <div className="space-y-2">
          <p>1. Cadastre seus <Link href="/equipamentos" className="text-blue-600 font-medium">equipamentos</Link></p>
          <p>2. Cadastre seus <Link href="/clientes" className="text-blue-600 font-medium">clientes</Link></p>
          <p>3. Crie <Link href="/contratos" className="text-blue-600 font-medium">contratos de locação</Link></p>
          <p>4. Acompanhe a <Link href="/dashboard" className="text-blue-600 font-medium">disponibilidade</Link> no dashboard</p>
        </div>
      </div>
    </div>
  )
}