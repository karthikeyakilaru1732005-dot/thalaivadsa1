import React, { useState, useEffect, useRef } from 'react';
import io from 'socket.io-client';
import Peer from 'simple-peer';
import { Mic, MicOff, Video, VideoOff, Send, LogOut, Monitor, Code, Music } from 'lucide-react';

const SOCKET_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';

function App() {
    const [roomId, setRoomId] = useState('');
    const [userName, setUserName] = useState('');
    const [inRoom, setInRoom] = useState(false);
    const [socket, setSocket] = useState(null);
    const [stream, setStream] = useState(null);
    const [remoteStream, setRemoteStream] = useState(null);
    const [mode, setMode] = useState('coding'); // 'coding' or 'chill'
    const [inputUrl, setInputUrl] = useState('');
    const [partnerName, setPartnerName] = useState('Partner');

    const [micOn, setMicOn] = useState(true);
    const [videoOn, setVideoOn] = useState(true);
    const [isScreenSharing, setIsScreenSharing] = useState(false);

    const myVideo = useRef();
    const remoteVideo = useRef();
    const connectionRef = useRef();

    const handleJoin = (id) => {
        if (!userName) return alert('Please enter your name');
        const rId = id || roomId || Math.random().toString(36).substring(7);
        setRoomId(rId);
        setInRoom(true);
    };

    useEffect(() => {
        if (inRoom) {
            const newSocket = io(SOCKET_URL);
            setSocket(newSocket);

            navigator.mediaDevices.getUserMedia({ video: true, audio: true })
                .then((currentStream) => {
                    setStream(currentStream);
                    if (myVideo.current) myVideo.current.srcObject = currentStream;

                    newSocket.emit('join-room', { roomId, userName });

                    // When joining a room with an existing user
                    newSocket.on('existing-user', (user) => {
                        console.log('Existing user found:', user);
                        setPartnerName(user.name);
                        callUser(user.id, currentStream, newSocket);
                    });

                    // When a new user joins after you
                    newSocket.on('user-joined', ({ name, id }) => {
                        console.log('New user joined:', name, id);
                        setPartnerName(name);
                        // Don't call here - let the new user initiate the call
                    });

                    newSocket.on('offer', ({ from, sdp }) => {
                        console.log('Received offer from:', from);
                        answerCall(from, sdp, currentStream, newSocket);
                    });

                    newSocket.on('answer', ({ from, sdp }) => {
                        console.log('Received answer from:', from);
                        if (connectionRef.current) {
                            connectionRef.current.signal(sdp);
                        }
                    });

                    newSocket.on('problem-synced', ({ url }) => {
                        if (confirm(`Partner shared a DSA problem: ${url}. Open now?`)) {
                            window.open(url, '_blank');
                        }
                    });

                    newSocket.on('chill-synced', ({ url }) => {
                        setMode('chill');
                        if (confirm(`Chill Mode! Partner shared a link: ${url}. Watch together?`)) {
                            window.open(url, '_blank');
                        }
                    });

                    newSocket.on('mode-switched', ({ mode }) => {
                        setMode(mode);
                    });

                    newSocket.on('error', (msg) => {
                        alert(msg);
                        window.location.reload();
                    });

                    newSocket.on('user-left', () => {
                        setRemoteStream(null);
                        setPartnerName('Partner');
                        if (connectionRef.current) connectionRef.current.destroy();
                    });
                })
                .catch(err => {
                    console.error('Error accessing media devices:', err);
                    alert('Could not access camera/microphone. Please grant permissions.');
                });

            return () => {
                if (newSocket) newSocket.disconnect();
                if (stream) {
                    stream.getTracks().forEach(track => track.stop());
                }
            };
        }
    }, [inRoom, roomId, userName]);

    const callUser = (id, currentStream, s) => {
        console.log('Calling user:', id);
        const peer = new Peer({
            initiator: true,
            trickle: false,
            stream: currentStream,
            config: {
                iceServers: [
                    { urls: 'stun:stun.l.google.com:19302' },
                    { urls: 'stun:stun1.l.google.com:19302' }
                ]
            }
        });

        peer.on('signal', (data) => {
            console.log('Sending offer to:', id);
            s.emit('offer', { target: id, sdp: data });
        });

        peer.on('stream', (remoteStream) => {
            console.log('Received remote stream in call');
            console.log('Remote stream tracks:', remoteStream.getTracks());
            setRemoteStream(remoteStream);
        });

        peer.on('error', (err) => {
            console.error('Peer error:', err);
        });

        connectionRef.current = peer;
    };

    const answerCall = (from, sdp, currentStream, s) => {
        console.log('Answering call from:', from);
        const peer = new Peer({
            initiator: false,
            trickle: false,
            stream: currentStream,
            config: {
                iceServers: [
                    { urls: 'stun:stun.l.google.com:19302' },
                    { urls: 'stun:stun1.l.google.com:19302' }
                ]
            }
        });

        peer.on('signal', (data) => {
            console.log('Sending answer to:', from);
            s.emit('answer', { target: from, sdp: data });
        });

        peer.on('stream', (remoteStream) => {
            console.log('Received remote stream in answer');
            console.log('Remote stream tracks:', remoteStream.getTracks());
            setRemoteStream(remoteStream);
        });

        peer.on('error', (err) => {
            console.error('Peer error:', err);
        });

        peer.signal(sdp);
        connectionRef.current = peer;
    };

    // Handle remote stream attachment
    useEffect(() => {
        if (remoteStream && remoteVideo.current) {
            console.log('Attaching remote stream to video element');
            remoteVideo.current.srcObject = remoteStream;
            // Force play in case autoplay doesn't work
            remoteVideo.current.play().catch(err => {
                console.error('Error playing remote video:', err);
            });
        }
    }, [remoteStream]);

    const syncGenericProblem = () => {
        if (!inputUrl) return;
        if (mode === 'coding') {
            socket.emit('sync-problem', { roomId, url: inputUrl });
        } else {
            socket.emit('sync-chill', { roomId, url: inputUrl });
        }
        window.open(inputUrl, '_blank');
        setInputUrl('');
    };

    const toggleMode = (newMode) => {
        setMode(newMode);
        socket.emit('switch-mode', { roomId, mode: newMode });
    };

    const toggleMic = () => {
        if (stream) {
            stream.getAudioTracks()[0].enabled = !micOn;
            setMicOn(!micOn);
        }
    };

    const toggleVideo = () => {
        if (stream) {
            stream.getVideoTracks()[0].enabled = !videoOn;
            setVideoOn(!videoOn);
        }
    };

    const shareScreen = async () => {
        try {
            const screenStream = await navigator.mediaDevices.getDisplayMedia({ cursor: true });
            const screenTrack = screenStream.getVideoTracks()[0];

            if (connectionRef.current && stream) {
                const sender = connectionRef.current._pc.getSenders().find(s => s.track && s.track.kind === 'video');
                if (sender) {
                    sender.replaceTrack(screenTrack);
                }
            }

            if (myVideo.current) {
                myVideo.current.srcObject = screenStream;
            }
            setIsScreenSharing(true);

            screenTrack.onended = () => {
                if (connectionRef.current && stream) {
                    const sender = connectionRef.current._pc.getSenders().find(s => s.track && s.track.kind === 'video');
                    if (sender) {
                        sender.replaceTrack(stream.getVideoTracks()[0]);
                    }
                }
                if (myVideo.current) {
                    myVideo.current.srcObject = stream;
                }
                setIsScreenSharing(false);
            };
        } catch (e) {
            console.error('Screen share error:', e);
        }
    };

    if (!inRoom) {
        return (
            <div className="landing-page">
                <div className="glass-card">
                    <h1>DSA Pair Room</h1>
                    <p style={{ textAlign: 'center', color: '#6b7280', fontSize: '0.9rem', marginBottom: '2rem' }}>
                        Premium collaboration for dedicated developers.
                    </p>
                    <div className="input-group">
                        <span className="input-label">Username</span>
                        <input
                            className="premium-input"
                            type="text"
                            placeholder="John Doe"
                            value={userName}
                            onChange={(e) => setUserName(e.target.value)}
                        />
                    </div>
                    <div className="input-group">
                        <span className="input-label">Room ID</span>
                        <input
                            className="premium-input"
                            type="text"
                            placeholder="leave empty to auto-generate"
                            value={roomId}
                            onChange={(e) => setRoomId(e.target.value)}
                        />
                    </div>
                    <button className="premium-btn" onClick={() => handleJoin()}>Enter Room</button>
                </div>
            </div>
        );
    }

    return (
        <div className="premium-container">
            <div className="videos-container">
                <div className={`video-frame ${micOn ? 'speaking' : ''}`}>
                    <video playsInline muted ref={myVideo} autoPlay />
                    <div className="user-name-tag">You ({userName})</div>
                </div>
                <div className={`video-frame ${remoteStream ? 'speaking' : ''}`}>
                    {remoteStream ? (
                        <video playsInline ref={remoteVideo} autoPlay />
                    ) : (
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#9ca3af', fontSize: '0.9rem' }}>
                            Waiting for {partnerName}...
                        </div>
                    )}
                    <div className="user-name-tag">{partnerName}</div>
                </div>
            </div>

            <div className="mode-indicator">
                <div className={`mode-badge ${mode === 'chill' ? 'chill' : ''}`}>
                    {mode === 'coding' ? (
                        <><Code size={18} style={{ marginRight: '8px', verticalAlign: 'middle' }} /> Coding Mode</>
                    ) : (
                        <><Music size={18} style={{ marginRight: '8px', verticalAlign: 'middle' }} /> Chill Mode</>
                    )}
                </div>

                <div style={{ display: 'flex', gap: '1rem' }}>
                    <button
                        className="premium-btn"
                        style={{
                            width: 'auto',
                            padding: '0.6rem 2rem',
                            background: mode === 'coding' ? '#8b5cf6' : 'white',
                            color: mode === 'coding' ? 'white' : '#8b5cf6',
                            border: '1px solid #8b5cf6'
                        }}
                        onClick={() => toggleMode('coding')}
                    >
                        Switch to Coding
                    </button>
                    <button
                        className="premium-btn"
                        style={{
                            width: 'auto',
                            padding: '0.6rem 2rem',
                            background: mode === 'chill' ? '#10b981' : 'white',
                            color: mode === 'chill' ? 'white' : '#10b981',
                            border: '1px solid #10b981'
                        }}
                        onClick={() => toggleMode('chill')}
                    >
                        Switch to Chill
                    </button>
                </div>
            </div>

            <div className="bottom-bar">
                <div className="control-group">
                    <button className={`round-btn ${!micOn ? 'off' : ''}`} onClick={toggleMic} title={micOn ? 'Mute' : 'Unmute'}>
                        {micOn ? <Mic size={20} /> : <MicOff size={20} />}
                    </button>
                    <button className={`round-btn ${!videoOn ? 'off' : ''}`} onClick={toggleVideo} title={videoOn ? 'Turn off camera' : 'Turn on camera'}>
                        {videoOn ? <Video size={20} /> : <VideoOff size={20} />}
                    </button>
                    <button className={`round-btn ${isScreenSharing ? 'off' : ''}`} onClick={shareScreen} title="Share screen">
                        <Monitor size={20} />
                    </button>
                </div>

                <div className="input-sync-container">
                    <input
                        className="sync-input"
                        type="text"
                        placeholder={mode === 'coding' ? "Paste DSA Link (GfG, LeetCode...)" : "Paste YouTube / Fun Link..."}
                        value={inputUrl}
                        onChange={(e) => setInputUrl(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && syncGenericProblem()}
                    />
                    <button
                        className="round-btn"
                        style={{ background: '#8b5cf6', color: 'white', border: 'none' }}
                        onClick={syncGenericProblem}
                        title="Share link"
                    >
                        <Send size={20} />
                    </button>
                </div>

                <button className="leave-button" onClick={() => window.location.reload()} title="Leave room">
                    <LogOut size={18} /> Leave
                </button>
            </div>
        </div>
    );
}

export default App;
