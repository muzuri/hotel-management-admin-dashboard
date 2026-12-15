import { useState } from 'react';
import { CirclePlus, Lock } from 'lucide-react';
import Header from '../components/common/Header';
import RoomTable from '../components/rooms/RoomTable';
import RoomRegisterForm from '../components/rooms/RoomRegisterForm';
import EditRoom from '../components/rooms/EditRoom';
import AllLockedRooms from '../components/rooms/AllLockedRooms';


const RoomPage = () => {
  const [message, setMessage] = useState("roomList");
  const updateMessage = (newMessage) => {
    setMessage(newMessage);
  };

  const navigationButtons = [
    { view: "newRoom", label: "Add new Room", icon: CirclePlus, active: message === "newRoom" },
    { view: "lockedRooms", label: "Locked Rooms", icon: Lock, active: message === "lockedRooms" },
  ];
  
  return (
    <div className='flex-1 overflow-auto relative z-10'>
        <Header title={"Rooms"}></Header>
        <main className='max-w-7xl mx-auto py-6 px-4 lg:px-8'>
        <div className='mb-6 flex flex-wrap gap-2' role='group' aria-label='Room views'>
          {navigationButtons.map(({ view, label, icon: Icon, active }) => (
            <button
              key={view}
              type='button'
              aria-pressed={active}
              onClick={() => updateMessage(view)}
              className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 ${
                active
                  ? 'border-indigo-500/50 bg-indigo-500/20 text-indigo-200'
                  : 'border-gray-700 bg-gray-800/70 text-gray-300 hover:border-gray-600 hover:bg-gray-700 hover:text-white'
              }`}
            >
              <Icon size={16} aria-hidden='true' />
              {label}
            </button>
          ))}
        </div>
        {
          message ==='editRoom'
        ? <EditRoom/>
        :message ==='newRoom'
        ? <RoomRegisterForm updateMessage={updateMessage}/>
        :message === 'lockedRooms'
        ? <AllLockedRooms/>
        : <RoomTable updateMessage={updateMessage}></RoomTable>
        }
        </main>
    </div>
  )
}

export default RoomPage