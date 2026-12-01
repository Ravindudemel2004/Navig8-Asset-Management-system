import { Badge } from "./ui/Badge";

interface AvailabilityCalendarProps {
  bookedSlots?: { start: string; end: string }[];
  blockedSlots?: { start: string; end: string }[];
}

export function AvailabilityCalendar({
  bookedSlots = [],
  blockedSlots = [],
}: AvailabilityCalendarProps) {
  return (
    <div className="rounded-lg border border-gray-200 p-4">
      <h3 className="mb-3 text-sm font-medium text-gray-700">Availability</h3>
      <div className="flex flex-wrap gap-2">
        <Badge variant="success">Available</Badge>
        <Badge variant="error">Booked</Badge>
        <Badge variant="warning">Blocked</Badge>
      </div>
      <div className="mt-3 space-y-1 text-xs text-gray-500">
        {bookedSlots.map((slot, i) => (
          <div key={`b-${i}`}>
            Booked: {slot.start} - {slot.end}
          </div>
        ))}
        {blockedSlots.map((slot, i) => (
          <div key={`k-${i}`}>
            Blocked: {slot.start} - {slot.end}
          </div>
        ))}
      </div>
    </div>
  );
}