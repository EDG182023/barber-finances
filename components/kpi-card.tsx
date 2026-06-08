import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { TrendingUp, TrendingDown, Minus } from "lucide-react"
import { formatCurrency } from "@/lib/utils/format"
import { cn } from "@/lib/utils"
import type { LucideIcon } from "lucide-react"

interface KpiCardProps {
  title: string
  value: number
  isCurrency?: boolean
  pctChange?: number
  icon: LucideIcon
  description?: string
  variant?: "default" | "success" | "warning" | "destructive"
}

export function KpiCard({
  title,
  value,
  isCurrency = true,
  pctChange,
  icon: Icon,
  description,
  variant = "default",
}: KpiCardProps) {
  const isPositive = pctChange !== undefined && pctChange > 0
  const isNegative = pctChange !== undefined && pctChange < 0

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
        <div
          className={cn(
            "flex size-9 items-center justify-center rounded-lg",
            variant === "success" && "bg-green-500/10 text-green-500",
            variant === "warning" && "bg-primary/10 text-primary",
            variant === "destructive" && "bg-destructive/10 text-destructive",
            variant === "default" && "bg-muted text-muted-foreground"
          )}
        >
          <Icon className="size-4" />
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex items-end justify-between gap-2">
          <div>
            <p className="text-2xl font-bold text-foreground">
              {isCurrency ? formatCurrency(value) : value.toLocaleString("es-AR")}
            </p>
            {description && (
              <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
            )}
          </div>
          {pctChange !== undefined && (
            <Badge
              variant="secondary"
              className={cn(
                "flex items-center gap-1 text-xs",
                isPositive && "bg-green-500/10 text-green-500",
                isNegative && "bg-destructive/10 text-destructive"
              )}
            >
              {isPositive ? (
                <TrendingUp className="size-3" />
              ) : isNegative ? (
                <TrendingDown className="size-3" />
              ) : (
                <Minus className="size-3" />
              )}
              {Math.abs(pctChange)}%
            </Badge>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
