import { useState, useMemo } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import {
  RefreshCw,
  Search,
  ChevronLeft,
  ChevronRight,
  Building2,
  Users,
  Crown,
  UserCircle,
  User,
  HelpCircle,
  Calendar,
  Loader2
} from 'lucide-react'
import { callAIAgent } from '@/utils/aiAgent'
import { cn } from '@/lib/utils'

// TypeScript interfaces from ACTUAL test response
interface Lead {
  person_name: string
  designation: string
  seniority_tier: string
  is_high_priority: boolean
  priority_keywords: string[]
  message_text: string
  timestamp: string
}

interface CompanyLeads {
  company_name: string
  leads: Lead[]
}

interface AgentResult {
  total_leads: number
  high_priority_count: number
  leads_by_company: CompanyLeads[]
  summary: string
}

interface AgentResponse {
  status: 'success' | 'error'
  result: AgentResult
  metadata: {
    agent_name: string
    timestamp: string
    channel?: string
  }
}

const AGENT_ID = "6970efa41d92f5e2dd22abb3"

// Tier configuration
const TIER_CONFIG = {
  'Tier 1: CXO/Director/Founder': {
    label: 'Tier 1',
    icon: Crown,
    color: '#dc2626',
    bgColor: 'bg-red-600',
    textColor: 'text-red-600'
  },
  'Tier 2: VP/Architect': {
    label: 'Tier 2',
    icon: UserCircle,
    color: '#f97316',
    bgColor: 'bg-orange-600',
    textColor: 'text-orange-600'
  },
  'Tier 3: Manager/IC': {
    label: 'Tier 3',
    icon: User,
    color: '#eab308',
    bgColor: 'bg-yellow-600',
    textColor: 'text-yellow-600'
  },
  'Tier 4: Unknown': {
    label: 'Tier 4',
    icon: HelpCircle,
    color: '#9ca3af',
    bgColor: 'bg-gray-600',
    textColor: 'text-gray-600'
  }
}

// Helper functions defined outside component
function getTierConfig(tier: string) {
  return TIER_CONFIG[tier as keyof typeof TIER_CONFIG] || TIER_CONFIG['Tier 4: Unknown']
}

function formatDate(dateString: string) {
  const date = new Date(dateString)
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

function getTierFromString(tier: string): string {
  if (tier.includes('Tier 1')) return 'Tier 1: CXO/Director/Founder'
  if (tier.includes('Tier 2')) return 'Tier 2: VP/Architect'
  if (tier.includes('Tier 3')) return 'Tier 3: Manager/IC'
  return 'Tier 4: Unknown'
}

// Sub-components defined OUTSIDE Home() to prevent re-creation
function MetricsBar({ response, leadsByTier }: {
  response: AgentResponse | null
  leadsByTier: { tier: string; count: number }[]
}) {
  if (!response || !response.result || !response.result.leads_by_company) return null

  const totalCompanies = response.result.leads_by_company.length

  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
      <Card className="bg-gray-800 border-gray-700">
        <CardContent className="pt-6">
          <div className="text-gray-400 text-sm mb-1">High-Priority Leads</div>
          <div className="text-3xl font-bold text-purple-400">
            {response.result.high_priority_count}
          </div>
        </CardContent>
      </Card>

      <Card className="bg-gray-800 border-gray-700">
        <CardContent className="pt-6">
          <div className="text-gray-400 text-sm mb-1">Companies</div>
          <div className="text-3xl font-bold text-indigo-400">
            {totalCompanies}
          </div>
        </CardContent>
      </Card>

      {leadsByTier.map(({ tier, count }) => {
        const config = getTierConfig(tier)
        const Icon = config.icon
        return (
          <Card key={tier} className="bg-gray-800 border-gray-700">
            <CardContent className="pt-6">
              <div className="flex items-center gap-2 text-gray-400 text-sm mb-1">
                <Icon className="w-4 h-4" style={{ color: config.color }} />
                {config.label}
              </div>
              <div className="text-3xl font-bold text-white">{count}</div>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}

function CompanyCard({
  company,
  onCardClick
}: {
  company: CompanyLeads
  onCardClick: (company: CompanyLeads) => void
}) {
  const tierCounts = useMemo(() => {
    const counts: Record<string, number> = {}
    company.leads.forEach(lead => {
      const tier = getTierFromString(lead.seniority_tier)
      counts[tier] = (counts[tier] || 0) + 1
    })
    return counts
  }, [company.leads])

  const totalLeads = company.leads.length

  return (
    <Card
      className="bg-gray-800 border-gray-700 hover:border-purple-500 cursor-pointer transition-all hover:scale-105"
      onClick={() => onCardClick(company)}
    >
      <CardHeader>
        <CardTitle className="text-lg font-bold text-white flex items-center gap-2">
          <Building2 className="w-5 h-5 text-purple-400" />
          {company.company_name}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="text-gray-400 text-sm mb-3">
          {totalLeads} {totalLeads === 1 ? 'lead' : 'leads'}
        </div>

        <div className="space-y-2">
          {Object.entries(tierCounts).map(([tier, count]) => {
            const config = getTierConfig(tier)
            const percentage = (count / totalLeads) * 100
            const Icon = config.icon

            return (
              <div key={tier} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1 text-gray-400">
                    <Icon className="w-3 h-3" style={{ color: config.color }} />
                    {config.label}
                  </div>
                  <span className="text-gray-300">{count}</span>
                </div>
                <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
                  <div
                    className={cn("h-full", config.bgColor)}
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}

function LeadsModal({
  company,
  isOpen,
  onClose
}: {
  company: CompanyLeads | null
  isOpen: boolean
  onClose: () => void
}) {
  if (!company) return null

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-gray-800 border-gray-700 text-white max-w-3xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold flex items-center gap-2">
            <Building2 className="w-6 h-6 text-purple-400" />
            {company.company_name}
          </DialogTitle>
          <DialogDescription className="text-gray-400">
            {company.leads.length} {company.leads.length === 1 ? 'lead' : 'leads'}
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="max-h-[60vh]">
          <div className="space-y-4 pr-4">
            {company.leads.map((lead, index) => {
              const config = getTierConfig(getTierFromString(lead.seniority_tier))
              const Icon = config.icon

              return (
                <Card key={index} className="bg-gray-900 border-gray-700">
                  <CardContent className="pt-4">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <h4 className="text-lg font-bold text-white">{lead.person_name}</h4>
                        <div className="flex items-center gap-2 mt-1">
                          <Icon className="w-4 h-4" style={{ color: config.color }} />
                          <span className="text-sm text-gray-400">{lead.designation}</span>
                        </div>
                      </div>
                      {lead.is_high_priority && (
                        <Badge className="bg-red-600 text-white">High Priority</Badge>
                      )}
                    </div>

                    <div className="text-sm text-gray-300 mb-3">
                      {lead.message_text}
                    </div>

                    {lead.priority_keywords.length > 0 && (
                      <div className="flex flex-wrap gap-2 mb-3">
                        {lead.priority_keywords.map((keyword, i) => (
                          <Badge key={i} variant="outline" className="text-xs border-purple-500 text-purple-400">
                            {keyword}
                          </Badge>
                        ))}
                      </div>
                    )}

                    <div className="flex items-center gap-2 text-xs text-gray-500">
                      <Calendar className="w-3 h-3" />
                      {formatDate(lead.timestamp)}
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  )
}

function HeatmapSection({ response }: { response: AgentResponse | null }) {
  if (!response || !response.result || !response.result.leads_by_company || response.result.leads_by_company.length === 0) return null

  const allTiers = [
    'Tier 1: CXO/Director/Founder',
    'Tier 2: VP/Architect',
    'Tier 3: Manager/IC',
    'Tier 4: Unknown'
  ]

  const heatmapData = response.result.leads_by_company.map(company => {
    const tierCounts: Record<string, number> = {}
    allTiers.forEach(tier => { tierCounts[tier] = 0 })

    company.leads.forEach(lead => {
      const tier = getTierFromString(lead.seniority_tier)
      tierCounts[tier] = (tierCounts[tier] || 0) + 1
    })

    return {
      company: company.company_name,
      tierCounts,
      total: company.leads.length
    }
  })

  const maxCount = Math.max(...heatmapData.flatMap(d => Object.values(d.tierCounts)))

  function getHeatmapColor(count: number, tier: string) {
    if (count === 0) return 'bg-gray-800'
    const intensity = count / maxCount
    const config = getTierConfig(tier)

    if (tier.includes('Tier 1')) {
      if (intensity > 0.66) return 'bg-red-600'
      if (intensity > 0.33) return 'bg-red-700'
      return 'bg-red-800'
    } else if (tier.includes('Tier 2')) {
      if (intensity > 0.66) return 'bg-orange-600'
      if (intensity > 0.33) return 'bg-orange-700'
      return 'bg-orange-800'
    } else if (tier.includes('Tier 3')) {
      if (intensity > 0.66) return 'bg-yellow-600'
      if (intensity > 0.33) return 'bg-yellow-700'
      return 'bg-yellow-800'
    } else {
      if (intensity > 0.66) return 'bg-gray-500'
      if (intensity > 0.33) return 'bg-gray-600'
      return 'bg-gray-700'
    }
  }

  return (
    <Card className="bg-gray-800 border-gray-700">
      <CardHeader>
        <CardTitle className="text-white">Company-Tier Heatmap</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <div className="min-w-[600px]">
            {/* Header */}
            <div className="grid grid-cols-5 gap-2 mb-2">
              <div className="text-sm font-semibold text-gray-400">Company</div>
              {allTiers.map(tier => {
                const config = getTierConfig(tier)
                const Icon = config.icon
                return (
                  <div key={tier} className="text-sm font-semibold text-gray-400 flex items-center gap-1">
                    <Icon className="w-3 h-3" style={{ color: config.color }} />
                    {config.label}
                  </div>
                )
              })}
            </div>

            {/* Rows */}
            {heatmapData.map((row, i) => (
              <div key={i} className="grid grid-cols-5 gap-2 mb-2">
                <div className="text-sm font-medium text-white py-2">{row.company}</div>
                {allTiers.map(tier => {
                  const count = row.tierCounts[tier]
                  return (
                    <div
                      key={tier}
                      className={cn(
                        "rounded p-2 text-center text-sm font-bold text-white transition-all hover:scale-110",
                        getHeatmapColor(count, tier)
                      )}
                      title={`${row.company} - ${getTierConfig(tier).label}: ${count} leads`}
                    >
                      {count > 0 ? count : '-'}
                    </div>
                  )
                })}
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export default function Home() {
  const [response, setResponse] = useState<AgentResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [lastSynced, setLastSynced] = useState<string | null>(null)

  // Filters
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedTiers, setSelectedTiers] = useState<string[]>([
    'Tier 1: CXO/Director/Founder',
    'Tier 2: VP/Architect',
    'Tier 3: Manager/IC',
    'Tier 4: Unknown'
  ])
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  // Modal state
  const [selectedCompany, setSelectedCompany] = useState<CompanyLeads | null>(null)
  const [modalOpen, setModalOpen] = useState(false)

  const syncLeads = async () => {
    setLoading(true)
    setError(null)
    try {
      const result = await callAIAgent(
        "Fetch and analyze all leads from #lead-studio channel",
        AGENT_ID
      )

      if (result.success && result.response.status === 'success') {
        setResponse(result.response)
        setLastSynced(new Date().toISOString())
      } else {
        setError(result.error || 'Failed to sync leads')
      }
    } catch (e) {
      setError('Network error while syncing leads')
    } finally {
      setLoading(false)
    }
  }

  // Computed data
  const leadsByTier = useMemo(() => {
    if (!response || !response.result || !response.result.leads_by_company) return []

    const tierCounts: Record<string, number> = {
      'Tier 1: CXO/Director/Founder': 0,
      'Tier 2: VP/Architect': 0,
      'Tier 3: Manager/IC': 0,
      'Tier 4: Unknown': 0
    }

    response.result.leads_by_company.forEach(company => {
      company.leads.forEach(lead => {
        const tier = getTierFromString(lead.seniority_tier)
        tierCounts[tier] = (tierCounts[tier] || 0) + 1
      })
    })

    return Object.entries(tierCounts).map(([tier, count]) => ({ tier, count }))
  }, [response])

  const filteredCompanies = useMemo(() => {
    if (!response || !response.result || !response.result.leads_by_company) return []

    return response.result.leads_by_company
      .map(company => ({
        ...company,
        leads: company.leads.filter(lead => {
          const tier = getTierFromString(lead.seniority_tier)
          return selectedTiers.includes(tier)
        })
      }))
      .filter(company => {
        if (company.leads.length === 0) return false
        if (!searchQuery) return true
        return company.company_name.toLowerCase().includes(searchQuery.toLowerCase())
      })
  }, [response, searchQuery, selectedTiers])

  const toggleTier = (tier: string) => {
    setSelectedTiers(prev =>
      prev.includes(tier)
        ? prev.filter(t => t !== tier)
        : [...prev, tier]
    )
  }

  const handleCardClick = (company: CompanyLeads) => {
    setSelectedCompany(company)
    setModalOpen(true)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-900 to-gray-800">
      {/* Fixed Header */}
      <header className="bg-gray-800 border-b border-gray-700 sticky top-0 z-10">
        <div className="px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Users className="w-8 h-8 text-purple-500" />
            <h1 className="text-2xl font-bold text-white">Lead Studio</h1>
          </div>

          <div className="flex items-center gap-4">
            {lastSynced && (
              <div className="text-sm text-gray-400">
                Last synced: {formatDate(lastSynced)}
              </div>
            )}
            <Button
              onClick={syncLeads}
              disabled={loading}
              className="bg-purple-600 hover:bg-purple-700 text-white"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Fetching from #lead-studio...
                </>
              ) : (
                <>
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Sync Leads
                </>
              )}
            </Button>
          </div>
        </div>
      </header>

      <div className="flex">
        {/* Left Sidebar - Filters */}
        <aside
          className={cn(
            "bg-gray-800 border-r border-gray-700 transition-all duration-300",
            sidebarCollapsed ? "w-12" : "w-64"
          )}
        >
          <div className="p-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              className="w-full justify-center text-gray-400 hover:text-white mb-4"
            >
              {sidebarCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </Button>

            {!sidebarCollapsed && (
              <>
                <div className="mb-6">
                  <label className="text-sm font-semibold text-gray-400 mb-2 block">
                    Search Companies
                  </label>
                  <div className="relative">
                    <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500" />
                    <Input
                      placeholder="Search..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-9 bg-gray-900 border-gray-700 text-white"
                    />
                  </div>
                </div>

                <Separator className="bg-gray-700 mb-4" />

                <div>
                  <label className="text-sm font-semibold text-gray-400 mb-3 block">
                    Filter by Tier
                  </label>
                  <div className="space-y-3">
                    {Object.entries(TIER_CONFIG).map(([tier, config]) => {
                      const Icon = config.icon
                      return (
                        <div key={tier} className="flex items-center space-x-2">
                          <Checkbox
                            id={tier}
                            checked={selectedTiers.includes(tier)}
                            onCheckedChange={() => toggleTier(tier)}
                            className="border-gray-600"
                          />
                          <label
                            htmlFor={tier}
                            className="text-sm text-gray-300 cursor-pointer flex items-center gap-2"
                          >
                            <Icon className="w-4 h-4" style={{ color: config.color }} />
                            {config.label}
                          </label>
                        </div>
                      )
                    })}
                  </div>
                </div>
              </>
            )}
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 p-6">
          {error && (
            <Card className="bg-red-900 border-red-700 mb-6">
              <CardContent className="pt-6">
                <p className="text-red-200">{error}</p>
              </CardContent>
            </Card>
          )}

          {!response && !loading && (
            <div className="flex flex-col items-center justify-center h-[70vh] text-center">
              <Users className="w-16 h-16 text-gray-600 mb-4" />
              <h2 className="text-2xl font-bold text-gray-400 mb-2">No Leads Yet</h2>
              <p className="text-gray-500 mb-6">Click "Sync Leads" to fetch leads from #lead-studio</p>
            </div>
          )}

          {response && (
            <>
              {/* Metrics Bar */}
              <MetricsBar response={response} leadsByTier={leadsByTier} />

              {/* Company Cards Grid */}
              {filteredCompanies.length > 0 ? (
                <>
                  <h2 className="text-xl font-bold text-white mb-4">Companies</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
                    {filteredCompanies.map((company, i) => (
                      <CompanyCard
                        key={i}
                        company={company}
                        onCardClick={handleCardClick}
                      />
                    ))}
                  </div>
                </>
              ) : (
                <Card className="bg-gray-800 border-gray-700 mb-8">
                  <CardContent className="pt-6 text-center">
                    <p className="text-gray-400">No companies match your filters</p>
                  </CardContent>
                </Card>
              )}

              {/* Heatmap Section */}
              <HeatmapSection response={response} />
            </>
          )}
        </main>
      </div>

      {/* Leads Detail Modal */}
      <LeadsModal
        company={selectedCompany}
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
      />
    </div>
  )
}
