# -*- coding: utf-8 -*-
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
LESSONS=[]
MODULES=[
(1,'Computer Science','Обосновать алгоритм, модель памяти и конкурентного выполнения.','cs'),
(2,'Программирование','Написать и протестировать поддерживаемый Python-сервис и CLI.','programming'),
(3,'Backend Development','Спроектировать и реализовать контракт API и границы доверия.','programming'),
(4,'Database Engineering','Защитить инварианты данных и измерить стоимость запросов.','programming'),
(5,'Основы System Design','Перевести требования в расчёты, HLD, LLD и ADR.','architecture'),
(6,'Распределённые системы','Рассуждать о сбоях, консистентности и координации.','architecture'),
(7,'Архитектурные паттерны','Выбрать границы и паттерны по измеримым причинам.','architecture'),
(8,'Highload Engineering','Ограничить перегрузку и измерить узкое место.','infrastructure'),
(9,'Infrastructure & DevOps Architecture','Спроектировать наблюдаемую, безопасную и восстанавливаемую среду.','infrastructure'),
(10,'Проектирование реальных систем','Защитить архитектуру и портфолио с доказательствами.','architecture')]
def add(module,slug,title,topics,plain,theory,code,diagram,decision,tradeoffs,mistakes,assignment,criteria,questions,reference):
    sections=[]
    for paragraph in theory.strip().split('\n\n'):
        heading,text=paragraph.split('\n',1)
        sections.append(dict(title=heading,text=text))
    quiz=[]
    for i,line in enumerate(questions.strip().split('\n')):
        prompt,right,wrong1,wrong2,explanation=line.split('|')
        options=[wrong1,right,wrong2] if i%2 else [right,wrong1,wrong2]
        quiz.append(dict(prompt=prompt,options=options,answer=options.index(right),explanation=explanation))
    LESSONS.append(dict(id=slug,module=module,title=title,topics=topics.split(';'),plain=plain,sections=sections,code=code.strip(),language='go' if slug=='go-cli' else 'python' if module in [1,2,3] else 'text',diagram=diagram.split(' → '),decision=decision,tradeoffs=tradeoffs.split('|'),mistakes=mistakes.split('|'),assignment=assignment,criteria=criteria.split('|'),questions=quiz,interview=dict(question='Обоснуйте решение: '+title,answer=decision+' '+tradeoffs.split('|')[0]),reference=reference,minutes=20,theoryMinutes=6,practiceMinutes=14))
