import json, sys
if sys.argv[1]=='speech':
    from vosk import Model, KaldiRecognizer
    recognizer=KaldiRecognizer(Model('vosk-model-small-en-us-0.15'),16000)
    data=sys.stdin.buffer.read(960000)
    words=[]
    for i in range(0,len(data),8000):
        if recognizer.AcceptWaveform(data[i:i+8000]):
            words.append(json.loads(recognizer.Result())['text'])
    words.append(json.loads(recognizer.FinalResult())['text'])
    print(' '.join(words).strip())
else:
    import psutil as ps, time, getpass
    rows=[]
    for p in ps.process_iter():
        try:
            if p.username().split('\\')[-1]==getpass.getuser():
                p.cpu_percent()
                rows.append(p)
        except ps.Error: pass
    ps.cpu_percent()
    time.sleep(.15)
    result=[]
    for p in rows[:500]:
        try:
            result.append([p.pid,p.name(),p.cpu_percent(),round(p.memory_info().rss/1048576,1),p.status(),int(p.create_time()),p.username()])
        except ps.Error: pass
    print(json.dumps(dict(cpu=ps.cpu_percent(),count=len(ps.pids()),rows=result)))
