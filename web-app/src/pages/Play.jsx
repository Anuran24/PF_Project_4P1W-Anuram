import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { resourceApi } from '../api/axios';

export default function Play() {
    const { packId } = useParams();
    const navigate = useNavigate();

    const [puzzle, setPuzzle] = useState(null);
    const [loading, setLoading] = useState(true);
    const [guess, setGuess] = useState('');
    const [feedback, setFeedback] = useState(null);
    const [nextAvailable, setNextAvailable] = useState(false);
    const [completed, setCompleted] = useState(false);
    const [answerSlots, setAnswerSlots] = useState([]);
    const [poolLetters, setPoolLetters] = useState([]);

    useEffect(() => {
        loadNextPuzzle();
    }, [packId]);

    useEffect(() => {
        if (answerSlots.length > 0 && answerSlots.every(s => s !== null) && !feedback) {
            handleSubmit();
        }
    }, [answerSlots, feedback]);

    const loadNextPuzzle = async () => {
        try {
            setLoading(true);
            setFeedback(null);
            setGuess('');

            const res = await resourceApi.get(`/api/puzzles/next?packId=${packId}`);
            if (res.data.message === "Pack completed!") {
                setCompleted(true);
            } else {
                setPuzzle(res.data);
                if (res.data.answerLength && res.data.scrambledLetters) {
                    setAnswerSlots(Array(res.data.answerLength).fill(null));
                    setPoolLetters(res.data.scrambledLetters.split('').map((char, index) => ({ char, id: index, used: false })));
                }
            }
        } catch (err) {
            console.error(err);
            if (err.response?.status === 404) {
                setCompleted(true);
            }
        } finally {
            setLoading(false);
        }
    };

    const handlePoolLetterClick = (letterObj) => {
        if (letterObj.used || feedback?.correct) return;
        
        const firstEmptyIndex = answerSlots.findIndex(slot => slot === null);
        if (firstEmptyIndex === -1) return;
        
        const newSlots = [...answerSlots];
        newSlots[firstEmptyIndex] = letterObj;
        setAnswerSlots(newSlots);
        
        const newPool = poolLetters.map(p => p.id === letterObj.id ? { ...p, used: true } : p);
        setPoolLetters(newPool);
    };

    const handleSlotClick = (slotIndex) => {
        if (feedback?.correct) return;
        const slot = answerSlots[slotIndex];
        if (!slot) return;
        
        const newSlots = [...answerSlots];
        newSlots[slotIndex] = null;
        setAnswerSlots(newSlots);
        
        const newPool = poolLetters.map(p => p.id === slot.id ? { ...p, used: false } : p);
        setPoolLetters(newPool);
    };


    const handleSubmit = async (e) => {
        if (e) e.preventDefault();
        
        const currentGuess = answerSlots.map(s => s ? s.char : '').join('');
        if (!puzzle || currentGuess.length !== puzzle.answerLength) return;

        try {
            const res = await resourceApi.post('/api/game/submit', {
                puzzleId: puzzle.puzzleId,
                guess: currentGuess
            });

            setFeedback(res.data);
            setNextAvailable(res.data.nextAvailable);
        } catch (err) {
            console.error(err);
        }
    };

    if (loading) return <div className="container">Loading puzzle...</div>;

    if (completed) return (
        <div className="container" style={{ textAlign: 'center', marginTop: '10vh' }}>
            <div className="glass-card">
                <h1 style={{ color: 'var(--success)' }}>🎉 Pack Completed! 🎉</h1>
                <p style={{ margin: '20px 0' }}>You have solved all puzzles in this pack.</p>
                <button className="primary" onClick={() => navigate('/packs')}>
                    Choose Another Pack
                </button>
            </div>
        </div>
    );

    if (!puzzle) return <div className="container">Error loading puzzle.</div>;

    return (
        <div className="container" style={{ maxWidth: '600px' }}>
            <div className="glass-card" style={{ textAlign: 'center' }}>
                <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '20px' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Difficulty: {puzzle.difficulty}</span>
                </div>

                <div style={{ 
                    display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '4px', 
                    padding: '8px', background: '#ffffff', borderRadius: '12px', 
                    marginBottom: '20px', boxShadow: '0 8px 20px rgba(0,0,0,0.5)' 
                }}>
                    {puzzle.images.map(img => (
                        <div
                            key={img.imageId}
                            style={{
                                aspectRatio: '1/1',
                                backgroundImage: `url(${img.url})`,
                                backgroundSize: 'cover',
                                backgroundPosition: 'center',
                                borderRadius: '4px'
                            }}
                        />
                    ))}
                </div>


                <div style={{ display: 'flex', justifyContent: 'center', gap: '6px', marginBottom: '20px', flexWrap: 'wrap' }}>
                    {answerSlots.map((slot, idx) => (
                        <div
                            key={idx}
                            onClick={() => handleSlotClick(idx)}
                            style={{
                                width: '40px', height: '40px',
                                background: slot ? '#1e293b' : '#0f172a',
                                border: '2px solid #334155',
                                borderRadius: '6px',
                                color: '#fbbf24',
                                fontSize: '1.5rem', fontWeight: 'bold',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                cursor: slot && !feedback?.correct ? 'pointer' : 'default',
                                boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.5)',
                                textTransform: 'uppercase'
                            }}
                        >
                            {slot ? slot.char : ''}
                        </div>
                    ))}
                </div>

                <div style={{ 
                    display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '8px', 
                    maxWidth: '350px', margin: '0 auto', marginBottom: '20px',
                    padding: '15px', background: 'rgba(255,255,255,0.05)', borderRadius: '12px'
                }}>
                    {poolLetters.map((letter) => (
                        <button
                            key={letter.id}
                            onClick={() => handlePoolLetterClick(letter)}
                            disabled={letter.used || feedback?.correct}
                            style={{
                                padding: '10px 0',
                                background: letter.used ? 'transparent' : '#3b82f6',
                                border: letter.used ? 'none' : '1px solid #60a5fa',
                                borderRadius: '6px',
                                color: letter.used ? 'transparent' : 'white',
                                fontSize: '1.4rem', fontWeight: 'bold',
                                cursor: letter.used || feedback?.correct ? 'default' : 'pointer',
                                boxShadow: letter.used ? 'none' : '0 4px 0 #2563eb',
                                textTransform: 'uppercase',
                                transform: (letter.used || feedback?.correct) ? 'translateY(4px)' : 'none',
                                transition: 'transform 0.1s'
                            }}
                        >
                            {letter.char}
                        </button>
                    ))}
                </div>

                {feedback && (
                    <div style={{
                        marginTop: '20px',
                        padding: '15px',
                        borderRadius: '8px',
                        background: feedback.correct ? 'rgba(0, 245, 212, 0.1)' : 'rgba(255, 77, 77, 0.1)',
                        border: `1px solid ${feedback.correct ? 'var(--success)' : 'var(--error)'}`
                    }}>
                        <h3 style={{ color: feedback.correct ? 'var(--success)' : 'var(--error)' }}>
                            {feedback.correct ? 'Correct! ✅' : 'Incorrect ❌'}
                        </h3>
                        <p>{feedback.message}</p>
                        {feedback.correct && (
                            <p style={{ marginTop: '5px', color: 'var(--secondary)' }}>
                                +{feedback.scoreDelta} points!
                            </p>
                        )}

                        {feedback.correct && (
                            <div style={{ marginTop: '15px' }}>
                                {nextAvailable ? (
                                    <button className="primary" onClick={loadNextPuzzle}>
                                        Next Puzzle
                                    </button>
                                ) : (
                                    <button className="primary" onClick={() => setCompleted(true)}>
                                        Finish Pack
                                    </button>
                                )}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
