import { Card, CardContent } from "@/components/ui/card"
import type { LucideIcon } from "lucide-react"

interface AdminMetricCardProps {
  title: string
  value: number
  icon: LucideIcon
  description: string
  color: "blue" | "green" | "purple" | "amber" | "red"
}

const colorMap = {
  blue: {
    bg: "bg-blue-50",
    text: "text-blue-700",
    iconBg: "bg-blue-100",
    iconText: "text-blue-600",
  },
  green: {
    bg: "bg-green-50",
    text: "text-green-700",
    iconBg: "bg-green-100",
    iconText: "text-green-600",
  },
  purple: {
    bg: "bg-purple-50",
    text: "text-purple-700",
    iconBg: "bg-purple-100",
    iconText: "text-purple-600",
  },
  amber: {
    bg: "bg-amber-50",
    text: "text-amber-700",
    iconBg: "bg-amber-100",
    iconText: "text-amber-600",
  },
  red: {
    bg: "bg-red-50",
    text: "text-red-700",
    iconBg: "bg-red-100",
    iconText: "text-red-600",
  },
}

export function AdminMetricCard({ title, value, icon: Icon, description, color }: AdminMetricCardProps) {
  const colors = colorMap[color]

  return (
    <Card className={`${colors.bg} border-0`}>
      <CardContent className="pt-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium">{title}</p>
            <p className={`text-2xl font-bold ${colors.text}`}>{value.toLocaleString()}</p>
            <p className="text-xs text-gray-500 mt-1">{description}</p>
          </div>
          <div className={`p-2 rounded-full ${colors.iconBg}`}>
            <Icon className={`h-6 w-6 ${colors.iconText}`} />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export default AdminMetricCard
