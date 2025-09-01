"use client"

import { useState } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import {
  format,
  addMonths,
  subMonths,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  isSameMonth,
  isSameDay,
  isToday,
  isBefore,
} from "date-fns"

interface SimpleCalendarProps {
  selectedDate?: Date
  onDateChange?: (date: Date) => void
  minDate?: Date
  className?: string
}

export function SimpleCalendar({ selectedDate, onDateChange, minDate, className }: SimpleCalendarProps) {
  const [currentMonth, setCurrentMonth] = useState(new Date())

  // Get days in current month view
  const monthStart = startOfMonth(currentMonth)
  const monthEnd = endOfMonth(currentMonth)
  const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd })

  // Get day names for header
  const dayNames = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"]

  // Navigate to previous month
  const prevMonth = () => {
    setCurrentMonth(subMonths(currentMonth, 1))
  }

  // Navigate to next month
  const nextMonth = () => {
    setCurrentMonth(addMonths(currentMonth, 1))
  }

  // Handle date selection
  const handleDateClick = (day: Date) => {
    if (minDate && isBefore(day, minDate)) {
      return
    }
    onDateChange?.(day)
  }

  // Create calendar grid
  const createCalendarGrid = () => {
    const rows = []
    let days = [...daysInMonth]

    // Add days from previous month to start on Sunday
    const firstDayOfMonth = monthStart.getDay()
    if (firstDayOfMonth > 0) {
      const prevMonthDays = eachDayOfInterval({
        start: subMonths(monthStart, 1),
        end: subMonths(monthStart, 1),
      }).slice(-firstDayOfMonth)
      days = [...prevMonthDays, ...days]
    }

    // Add days from next month to complete the grid
    const remainingDays = 42 - days.length // 6 rows of 7 days
    if (remainingDays > 0) {
      const nextMonthDays = eachDayOfInterval({
        start: addMonths(monthStart, 1),
        end: addMonths(monthStart, 1),
      }).slice(0, remainingDays)
      days = [...days, ...nextMonthDays]
    }

    // Create rows with 7 days each
    for (let i = 0; i < days.length; i += 7) {
      rows.push(days.slice(i, i + 7))
    }

    return rows
  }

  const calendarGrid = createCalendarGrid()

  return (
    <div className={cn("w-full p-3", className)}>
      {/* Calendar header with month/year and navigation */}
      <div className="flex items-center justify-between mb-4">
        <Button variant="ghost" size="icon" onClick={prevMonth} className="h-7 w-7">
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <div className="font-medium">{format(currentMonth, "MMMM yyyy")}</div>
        <Button variant="ghost" size="icon" onClick={nextMonth} className="h-7 w-7">
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      {/* Calendar table */}
      <table className="w-full border-collapse">
        <thead>
          <tr>
            {dayNames.map((day) => (
              <th key={day} className="text-xs font-medium text-gray-500 pb-2 text-center">
                {day}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {calendarGrid.map((week, rowIndex) => (
            <tr key={rowIndex}>
              {week.map((day, colIndex) => {
                const isSelected = selectedDate ? isSameDay(day, selectedDate) : false
                const isCurrentMonth = isSameMonth(day, currentMonth)
                const isDisabled = minDate ? isBefore(day, minDate) : false

                return (
                  <td key={colIndex} className="p-0 text-center">
                    <button
                      type="button"
                      onClick={() => handleDateClick(day)}
                      disabled={isDisabled}
                      className={cn(
                        "w-8 h-8 mx-auto flex items-center justify-center text-sm rounded-full",
                        isSelected && "bg-purple-600 text-white",
                        !isSelected && isToday(day) && "border border-purple-300 font-medium",
                        !isSelected && !isCurrentMonth && "text-gray-400",
                        !isSelected && isCurrentMonth && !isToday(day) && "hover:bg-gray-100",
                        isDisabled && "opacity-50 cursor-not-allowed",
                      )}
                    >
                      {format(day, "d")}
                    </button>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
