#!/usr/bin/env python3
"""W3-1: build the coverage matrix (auto draft) and 40-candidate topic validation list.

This is a deterministic keyword-based DRAFT over local frontmatter. It is not a
substitute for editorial verification: every row records evidence_strength and
the JSON states `review_status: auto-draft-needs-editor-review`.
"""
from __future__ import annotations
import glob
import json
import re
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT_JSON = ROOT / "generator/data/coverage-matrix.json"
OUT_MD = ROOT / "docs/主题缺口验证清单-2026-12.md"

STAGES = ["策划/立项", "前期/准备", "拍摄/执行", "素材/交接", "后期/交付", "发布/复盘"]
ROLES = {
    "编剧/导演": r"故事|剧本|分镜|表演|导演|叙事|结构|logline|script|direct|story",
    "制片/统筹": r"预算|通告|制片|排期|许可|合同|团队|交付|produc|budget|schedule|permit|contract",
    "摄影/机位": r"摄影|镜头|机位|构图|焦段|相机|曝光|运镜|camera|lens|shot|frame|exposure",
    "灯光/美术": r"灯|布光|色温|美术|场景|light|color temp|set design|art",
    "录音/音乐": r"录音|收音|麦克风|麦|声音|混音|音乐|audio|sound|mic|mix|music",
    "剪辑/叙事": r"剪辑|粗剪|节奏|转场|字幕|时间线|edit|cut|subtitle|transition",
    "调色/特效动画": r"调色|色彩|合成|特效|动画|vfx|color|grade|animation|motion|render|3d",
    "运营/分发": r"平台|发布|封面|标题|流量|短视频|publish|platform|thumbnail|social|distribution|growth|SEO",
}
STAGE_KW = {
    "策划/立项": r"策划|方案|定位|立项|策略|目标|结构|类型|plan|strategy|concept|brief|goal",
    "前期/准备": r"准备|清单|勘景|预算|选购|测试|预演|准备|prep|checklist|scout|test|gear",
    "拍摄/执行": r"拍摄|布光|机位|现场|操作|设置|录制|shoot|shot|set|record|light",
    "素材/交接": r"备份|整理|命名|转码|代理|同步|导入|交接|backup|proxy|ingest|handoff|organize",
    "后期/交付": r"后期|剪辑|调色|混音|导出|交付|字幕|特效|渲染|edit|grade|mix|export|deliver|render",
    "发布/复盘": r"发布|平台|封面|标题|分发|版权|复盘|运营|publish|platform|thumbnail|distribution|review|rights",
}
FORMATS = [
    ("品牌片", "brand-film"), ("企业宣传片", "corporate-video"), ("课程视频", "course-video"),
    ("纪录短片", "documentary"), ("美食桌面", "food-video"), ("MV", "music-video"),
    ("房产空间", "real-estate-video"), ("短剧", "short-drama"), ("竖屏短剧", "vertical-drama"),
    ("活动片", "event"), ("实验影像", "experimental"), ("时尚美妆", "fashion-beauty-video"),
    ("访谈", "interview"), ("直播播客", "live-podcast"), ("新闻短片", "news"),
    ("产品广告", "product-ad"), ("运动短片", "sports-video"), ("口播", "talking-head"),
    ("教程", "tutorial"), ("Vlog", "vlog"), ("婚礼片", "wedding"),
    ("产品评测", "review"), ("知识讲解", "knowledge"), ("纪实跟拍", "observational"),
    ("竖屏信息流", "vertical-feed"),
]
CANDIDATES = [
    "口播视频的窗光与补光布置", "访谈双机位轴线与景别拼接", "活动快剪的音乐卡点与情绪段落", "旅行 Vlog 的现场收音清单",
    "带货短片 60 秒的证明镜头设计", "低成本一灯布光的人脸与背景分离", "室内混合色温白平衡校正", "手机拍视频的 Pro 模式与锁定曝光",
    "三脚架与稳定器的选择边界", "领夹麦与枪麦的同期声方案", "嘈杂环境下的备份录音与后期修复", "剪辑代理工作流与时间线整理",
    "粗剪到精剪的删减优先级", "无对白段落的节奏与呼吸", "调色示波器读法与肤色线", "HDR 与 SDR 交付的选择",
    "竖屏短剧的三秒钩子结构", "短剧对白戏的走位与轴线", "纪录片人物的等待式采访", "纪录片伦理与知情同意",
    "婚礼片的仪式优先拍摄清单", "MV 的歌曲线与镜头表对应", "品牌片的主张与证据匹配", "企业宣传片的六个拍点",
    "产品广告的三秒问题与十秒证明", "美食桌面的蒸汽与质感布光", "时尚美妆的皮肤质感与高光控制", "房地产空间动线拍摄",
    "直播播客的多轨录音与后期", "新闻短片的现场核实与字幕", "运动短片的升格与跟随拍摄", "教程视频的步骤验收设计",
    "课后作业与练习反馈模板", "字幕规范与双语排版", "交付规格与平台压缩参数", "封面缩略图的 200px 识别测试",
    "版权许可与音乐授权路径", "AI 视频工具的可控性评估", "AI 配音与真人录音的边界", "团队分工与通告单模板",
]


def load_docs():
    docs = []
    for p in sorted(glob.glob(str(ROOT / "content/*/zh/**/*.md"), recursive=True)):
        raw = Path(p).read_text(encoding="utf-8")
        if not raw.startswith("---"):
            continue
        fm = raw.split("---", 2)[1]
        d = {}
        for line in fm.splitlines():
            if ":" not in line:
                continue
            k, v = line.split(":", 1)
            k = k.strip(); v = v.strip()
            if k in ("title", "summary", "slug", "site", "type", "translation_key", "diagram", "canonical_path", "stage"):
                d[k] = v.strip("'\"")
            elif k == "aliases":
                d[k] = v
        d["text"] = " ".join(str(d.get(x, "")) for x in ("title", "summary", "aliases", "slug")).lower()
        docs.append(d)
    return docs


def phase_of(d: dict) -> str:
    stage = str(d.get("stage", "")).lower()
    text = d["text"]
    order = ["发布/复盘", "后期/交付", "素材/交接", "拍摄/执行", "前期/准备", "策划/立项"]
    # explicit stage hints first
    if stage in ("publish", "delivery", "deliver"):
        return "发布/复盘"
    if stage in ("post", "edit", "deliver", "animate", "animation"):
        return "后期/交付"
    if stage == "shoot":
        return "拍摄/执行"
    if stage in ("prep", "script", "producing"):
        return "前期/准备"
    for ph in order:
        if re.search(STAGE_KW[ph], text):
            return ph
    return "后期/交付"


def main() -> None:
    docs = load_docs()
    by_text = {}
    for r, rk in ROLES.items():
        for ph in STAGES:
            hits = []
            for d in docs:
                role_hit = re.search(rk, d["text"], re.I)
                if not role_hit:
                    continue
                phase_hit = (phase_of(d) == ph) or re.search(STAGE_KW[ph], d["text"], re.I)
                if not phase_hit:
                    continue
                score = 2 * len(re.findall(rk, d["text"], re.I)) + len(re.findall(STAGE_KW[ph], d["text"], re.I))
                title_hit = bool(re.search(rk, d.get("title", ""), re.I))
                hits.append((score + (3 if title_hit else 0), d))
            hits.sort(key=lambda x: (-x[0], x[1]["slug"]))
            top = hits[:4]
            strength = "strong" if hits and hits[0][0] >= 4 else ("medium" if hits else "none")
            by_text[(r, ph)] = {
                "support": [{"slug": d["slug"], "site": d["site"], "title": d["title"]} for _, d in top],
                "support_count": len(hits),
                "evidence_strength": strength,
                "status": "supported" if hits else "gap",
            }
    role_cells = []
    for r in ROLES:
        for i, ph in enumerate(STAGES, 1):
            cell = by_text[(r, ph)]
            role_cells.append({
                "role": r, "stage": ph, "cell_id": f"R{list(ROLES).index(r)+1}-S{i}",
                **cell,
                "deliverable": f"{r}在「{ph}」阶段的产出物/决策记录",
                "template_hint": "见 assets/templates 与对应页面模板入口（自动草稿未逐一绑定，需编辑复核）",
                "gap_action": "" if cell["status"] == "supported" else f"补 1 对双语页面或为现有页面补「{ph}」段落/模板",
            })
    format_cells = []
    for fi, (fname, fkey) in enumerate(FORMATS, 1):
        for si, ph in enumerate(STAGES, 1):
            hits = []
            for d in docs:
                if not re.search(re.escape(fname.split("（")[0]) if len(fname) > 1 else re.escape(fkey), d["text"], re.I):
                    if fkey not in d["text"] and fname not in d["text"] and fname[:2] not in d["text"]:
                        continue
                if phase_of(d) == ph or re.search(STAGE_KW[ph], d["text"], re.I):
                    hits.append(d)
            hits = hits[:3]
            format_cells.append({
                "format": fname, "format_key": fkey, "stage": ph, "cell_id": f"F{fi}-S{si}",
                "support": [{"slug": d["slug"], "site": d["site"], "title": d["title"]} for d in hits],
                "support_count": len(hits), "status": "supported" if hits else "gap",
            })
    types = Counter(d.get("type", "") for d in docs)
    sites = Counter(d.get("site", "") for d in docs)
    candidates = []
    for i, title in enumerate(CANDIDATES, 1):
        toks = [t for t in re.findall(r"[\u4e00-\u9fff]{2,}|[A-Za-z][A-Za-z0-9-]+", title) if t not in ("的", "与", "和")]
        matched = []
        for d in docs:
            score = sum(1 for t in toks if t.lower() in d["text"])
            if score >= max(2, len(toks) // 2):
                matched.append((score, d))
        matched.sort(key=lambda x: (-x[0], x[1]["slug"]))
        support = [{"slug": d["slug"], "site": d["site"], "title": d["title"]} for _, d in matched[:4]]
        if len(matched) >= 3:
            conclusion, reason = "不建（已有覆盖）", f"现有站点已有 {len(matched)} 页高相关支撑，优先补内链与对照表，避免重复页"
        elif len(matched) >= 1:
            conclusion, reason = "建（补缺/合并）", f"仅有 {len(matched)} 页部分覆盖，建议新建 1 对或并入现有页作独立章节"
        else:
            conclusion, reason = "建（空白缺口）", f"现有 {len(docs)} 对中未检索到高相关支撑，属于待验证缺口"
        candidates.append({
            "id": f"T{i:02d}", "topic": title, "hypothesis": "用户会主动检索该问题（假设，需 W4-7 用户访谈/搜索词验证）",
            "existing_support": support, "has_own_decision_table": False if conclusion.startswith("建") else None,
            "source_available": "待编辑核实（需可核查来源或复测记录）", "conclusion": conclusion, "reason": reason,
            "status": "auto-draft-needs-editor-review",
        })
    matrix = {
        "schema_version": 1,
        "generated_at": "2026-12-17",
        "review_status": "auto-draft-needs-editor-review",
        "method": f"Keyword matching over content/<site>/zh frontmatter (title+summary+aliases+slug); {len(docs)} bilingual pairs. Stage is inferred from frontmatter stage plus keyword heuristics. Counts are candidate support, not editorial sign-off.",
        "site_coverage": [{"site": s, "pairs": n} for s, n in sorted(sites.items())],
        "type_distribution": dict(sorted(types.items())),
        "role_stage_cells": role_cells,
        "format_stage_cells": format_cells,
        "summary": {
            "role_cells_total": len(role_cells),
            "role_cells_supported": sum(1 for c in role_cells if c["status"] == "supported"),
            "format_cells_total": len(format_cells),
            "format_cells_supported": sum(1 for c in format_cells if c["status"] == "supported"),
            "candidates_total": len(candidates),
            "candidates_build": sum(1 for c in candidates if c["conclusion"].startswith("建")),
            "candidates_skip": sum(1 for c in candidates if c["conclusion"].startswith("不建")),
        },
        "candidates": candidates,
    }
    if "--refresh-counts" in sys.argv and OUT_JSON.exists():
        old = json.loads(OUT_JSON.read_text(encoding="utf-8"))
        old["generated_at"] = "2026-12-17"
        old["counts_refreshed_at"] = "2026-12-17"
        old["method"] = f"Keyword matching over content/<site>/zh frontmatter (title+summary+aliases+slug); {len(docs)} bilingual pairs. Counts refreshed without changing the 2026-12-16 editorial verdicts on the 40 candidate topics."
        old["site_coverage"] = matrix["site_coverage"]
        old["type_distribution"] = matrix["type_distribution"]
        old["role_stage_cells"] = role_cells
        old["format_stage_cells"] = format_cells
        old["summary"]["role_cells_total"] = len(role_cells)
        old["summary"]["role_cells_supported"] = sum(1 for c in role_cells if c["status"] == "supported")
        old["summary"]["format_cells_total"] = len(format_cells)
        old["summary"]["format_cells_supported"] = sum(1 for c in format_cells if c["status"] == "supported")
        OUT_JSON.write_text(json.dumps(old, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(json.dumps({"refreshed": True, "pairs": len(docs), "site_coverage": old["site_coverage"], "type_distribution": old["type_distribution"], "summary": old["summary"]}, ensure_ascii=False))
        return
    OUT_JSON.write_text(json.dumps(matrix, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    s = matrix["summary"]
    lines = [
        "# 主题缺口验证清单（W3-1 自动草稿，待编辑复核）",
        "",
        "> 生成脚本：`generator/audits/make-coverage-matrix.py`；数据：`generator/data/coverage-matrix.json`（2026-12-17）。",
        "> **性质**：基于现有 {len(docs)} 对 frontmatter 的关键词匹配草稿。`用户需求证据` 一列全部是待验证假设；不能当作已完成用户研究。覆盖结论需编辑逐条复核后才能进入建页批次。",
        "",
        f"- 角色×阶段：{s['role_cells_supported']}/{s['role_cells_total']} 格有候选支撑页；片型×阶段：{s['format_cells_supported']}/{s['format_cells_total']} 格有候选支撑页。",
        f"- 40 个候选主题：建议建/合并 {s['candidates_build']} 个，已有覆盖不建 {s['candidates_skip']} 个。",
        "",
        "## 40 个候选主题结论",
        "",
        "| # | 候选主题 | 现有支撑（最多 4 页） | 需求证据 | 结论 | 依据 | 复核状态 |",
        "|---:|---|---|---|---|---|---|",
    ]
    for c in candidates:
        sup = "、".join(f"`{x['slug']}`" for x in c["existing_support"]) or "无高相关支撑"
        lines.append(f"| {c['id']} | {c['topic']} | {sup} | 假设，待验证 | {c['conclusion']} | {c['reason']} | 待编辑复核 |")
    lines += [
        "",
        "## 覆盖矩阵摘要",
        "",
        f"- 站点分布：{json.dumps(dict(sites), ensure_ascii=False)}",
        f"- 类型分布：{json.dumps(dict(sorted(types.items())), ensure_ascii=False)}",
        f"- 角色×阶段支持度：{s['role_cells_supported']}/{s['role_cells_total']}；片型×阶段支持度：{s['format_cells_supported']}/{s['format_cells_total']}。",
        "- 缺格与对应行动见 JSON 的 `gap_action`；本草稿不自动建页、不自动增补内容。",
    ]
    OUT_MD.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(json.dumps(s, ensure_ascii=False))


if __name__ == "__main__":
    main()
