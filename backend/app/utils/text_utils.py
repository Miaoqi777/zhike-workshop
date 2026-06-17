"""文本清洗工具"""

import re


def clean_text(text: str) -> str:
    """清洗提取的文本"""
    # 去除多余空白
    text = re.sub(r'[ \t]+', ' ', text)
    # 去除连续空行
    text = re.sub(r'\n{3,}', '\n\n', text)
    # 去除常见页眉页脚标记
    text = re.sub(r'^\d+\s*$', '', text, flags=re.MULTILINE)
    # 去除常见水印文本模式
    text = re.sub(r'仅供.*?使用', '', text)
    text = re.sub(r'Copyright.*?$', '', text, flags=re.MULTILINE)
    return text.strip()


def extract_code_blocks(text: str) -> list:
    """从文本中提取代码块"""
    import re
    # 匹配 ```language ... ``` 包裹的代码块
    pattern = r'```[\w]*\n(.*?)```'
    return re.findall(pattern, text, re.DOTALL)


def detect_text_type(text: str) -> str:
    """判断文本类型：code | formula | normal_text"""
    # 代码特征：包含关键字、括号、分号等
    code_keywords = ['int ', 'var ', 'let ', 'const ', 'def ', 'class ', 'public ', 'private ',
                     'function', 'return', 'import ', 'from ', '#include', 'printf', 'cout',
                     'if ', 'else ', 'for ', 'while ', '{', '}']
    code_score = sum(1 for kw in code_keywords if kw in text)

    # 公式特征：包含数学符号
    formula_symbols = ['=', '+', '-', '*', '/', '^', '∑', '∫', '√', '∂', 'α', 'β', 'π',
                       'f(x)', 'lim', 'log', 'sin', 'cos']
    formula_score = sum(1 for sym in formula_symbols if sym in text)

    if code_score >= 3:
        return "code"
    elif formula_score >= 3:
        return "formula"
    return "normal_text"


def split_text_semantic(text: str, chunk_size: int = 512, overlap: int = 128) -> list:
    """智能分块：优先按双换行→单换行→句号→空格切分"""
    from langchain.text_splitter import RecursiveCharacterTextSplitter

    splitter = RecursiveCharacterTextSplitter(
        chunk_size=chunk_size,
        chunk_overlap=overlap,
        separators=["\n\n", "\n", "。", ".", "；", ";", "，", ",", " ", ""],
        length_function=len,
    )
    return splitter.split_text(text)
