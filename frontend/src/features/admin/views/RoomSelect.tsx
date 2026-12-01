import { Select } from "../../../shared/components/ui/Select";
import { isRoom, roomLabels, type Location } from "../../assets/models/locations";

export function RoomSelect({ locations, id, value }: { locations: Location[]; id: string; value?: string | null }) {
  const departments = locations.filter(location => location.kind === "department");
  const rooms = locations.filter(location => isRoom(location.kind)
    && departments.some(department => department.id === location.parentId));
  return (
    <Select id={id} label="Room" name="locationId" required defaultValue={rooms.some(room => room.id === value) ? value ?? "" : ""}>
      <option value="">{rooms.length ? "Select a room" : "Create a room in Departments & Rooms first"}</option>
      {departments.map(department => {
        const places = rooms.filter(room => room.parentId === department.id);
        return places.length > 0 && (
          <optgroup label={department.name} key={department.id}>
            {places.map(room => <option value={room.id} key={room.id}>{room.name} · {isRoom(room.kind) && roomLabels[room.kind]}</option>)}
          </optgroup>
        );
      })}
    </Select>
  );
}
