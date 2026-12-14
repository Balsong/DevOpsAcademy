# -*- coding: utf-8 -*-
"""Compile authored chapters; never infer lesson prose from a topic title."""
import json
from pathlib import Path

ROOT=Path(__file__).resolve().parents[2]
MAP=json.loads((ROOT/'content/roadmap.json').read_text(encoding='utf-8'))
UNITS=[]


def unit(area, group, slug, title, theory, notes, command, practice, quiz, reference, risk, module=None):
    source=next(a for a in MAP['areas'] if a['id']==area)
    section=source['groups'][group]
    explanations=[n.strip() for n in notes.strip().splitlines() if n.strip()]
    if len(explanations)!=len(section['topics']):
        raise ValueError(f'{slug}: {len(explanations)} explanations for {len(section["topics"])} topics')
    if any(len(n)<80 for n in explanations):
        raise ValueError(f'{slug}: topic explanation is too short')
    paragraphs=[p.strip() for p in theory.strip().split('\n\n') if p.strip()]
    if len(paragraphs)<2:
        raise ValueError(f'{slug}: missing conceptual explanation')
    syntax,purpose,arguments,example,output,mistake=command
    environment,context,task,criteria=practice
    prompt,options,answer,explanation=quiz
    ident='course-'+slug
    result=dict(id=ident,module=module if module is not None else source['module'],area=area,title=title,
        summary=paragraphs[0],minutes=min(30,8+len(explanations)),priority=section['topics'][0]['priority'],
        theory=paragraphs,remember=explanation,work=context,risk=risk,
        command=dict(syntax=syntax,purpose=purpose,arguments=arguments,example=example,output=output,mistake=mistake),
        quiz=dict(id='quiz-'+slug,prompt=prompt,options=options,answer=answer,explanation=explanation),
        reference=reference,status='draft',authoredAt='2026-12-14',cardId='lesson-card-'+ident,
        sections=[dict(topicId=t['id'],title=t['title'],text=n) for t,n in zip(section['topics'],explanations)],
        practice=dict(environment=environment,task=task,criteria=criteria,verification='self-check'),
        prerequisites=[],sourceGroup=section['title'])
    UNITS.append(result)
    return result


def extra(slug,module,area,title,theory,sections,command,practice,quiz,reference,risk):
    # Additional curriculum subjects absent from the source PDF.
    syntax,purpose,arguments,example,output,mistake=command
    environment,context,task,criteria=practice
    prompt,options,answer,explanation=quiz
    ident='course-'+slug
    UNITS.append(dict(id=ident,module=module,area=area,title=title,summary=theory[0],minutes=15,priority='P0',
      theory=theory,remember=explanation,work=context,risk=risk,
      command=dict(syntax=syntax,purpose=purpose,arguments=arguments,example=example,output=output,mistake=mistake),
      quiz=dict(id='quiz-'+slug,prompt=prompt,options=options,answer=answer,explanation=explanation),reference=reference,
      status='draft',authoredAt='2026-12-14',cardId='lesson-card-'+ident,
      sections=[dict(title=t,text=p) for t,p in sections],
      practice=dict(environment=environment,task=task,criteria=criteria,verification='self-check'),prerequisites=[]))
