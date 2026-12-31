import DOMPurify from 'dompurify';
import parse, {DOMNode, domToReact, Element as HtmlElement, HTMLReactParserOptions, Text as HtmlText} from 'html-react-parser';
import {Link} from "react-router-dom";
import InsertLinkIcon from '@mui/icons-material/InsertLink';
import {Tooltip} from "@mui/material";
import {SyntheticEvent} from "react";

type TagNode = HtmlElement & {
    children?: DOMNode[];
    childNodes?: DOMNode[];
    attribs: Record<string, string>;
    name: string;
    parent: TagNode | null;
};

const TABLE_PARTS = new Set(['table', 'thead', 'tbody', 'tfoot', 'tr', 'colgroup']);

const isTagNode = (node: DOMNode): node is TagNode => {
    return node.type === 'tag' && 'name' in node;
};

export const parseRenderMain = (content: string, tooltipContent : string, handleTooltipOpen: (event: SyntheticEvent) => void) : ReturnType<typeof domToReact> => {

    // Returns the router path for a link to this site, or null for anything else.
    const internalPath = (href: string): string | null => {
        const base = (import.meta.env.VITE_SITE_URL ?? '').toString().replace(/\/+$/, '');
        if (!base || !href.toLowerCase().startsWith(base.toLowerCase())) return null;

        const rest = href.slice(base.length);
        // "https://site.example.evil.com" shares the prefix but is another host.
        if (rest && !/^[/?#]/.test(rest)) return null;

        // A leading "//" or "/\" would make the router treat the path as an external URL.
        return '/' + rest.replace(/[\t\n\r]/g, '').replace(/^[/\\]+/, '');
    }

    const stripElementServer = (element: string): string => {
        return element.substring(element.lastIndexOf(import.meta.env.VITE_API) + import.meta.env.VITE_API.length + 1);
    }

    const afterSlash = (element: string): string => {
        return element.substring(element.lastIndexOf('/') + 1);
    }

    const options: HTMLReactParserOptions = {
        replace: (element : DOMNode) => {
            // React rejects whitespace between table parts; everywhere else it separates words.
            if (element.type === 'text') {
                const text = element as HtmlText;
                const parent = text.parent as TagNode | null;
                if (parent && TABLE_PARTS.has(parent.name) && !text.data.trim()) return <></>;
                return;
            }
            if (!isTagNode(element)) return;

            const name = element.name;
            const attribs = element.attribs ?? {};
            const parentName = element.parent && isTagNode(element.parent) ? element.parent.name : '';

            const apiUrl = (import.meta.env.VITE_API ?? '').toString();

            if (name.toLowerCase() === 'a') {
                const href = (attribs.href ?? '');
                const path = internalPath(href);
                if (path !== null) {
                    const children = element.children ?? element.childNodes ?? [];
                    return (<Tooltip title={tooltipContent} arrow onOpen={handleTooltipOpen}><Link to={path}>{domToReact(children as DOMNode[], options)}</Link></Tooltip>);
                } else {
                    // Keep everything inside the link; a link with no content shows its address.
                    const children = (element.children ?? element.childNodes ?? []) as DOMNode[];
                    const label = children.length ? domToReact(children, options) : attribs.href;
                    return (<><a href={attribs.href} target="_blank" rel="nofollow noopener noreferrer">{label}<InsertLinkIcon fontSize="small" sx={{verticalAlign: "middle"}} /></a></>);
                }
            }

            if (name.toLowerCase() === 'img' && !attribs.parsed && parentName.toLowerCase() !== 'a') {
                const src = (attribs.src ?? '');
                if (src.toLowerCase().startsWith(apiUrl.toLowerCase())) {
                    const upload = stripElementServer(src);
                    attribs.parsed = "true";
                    return (<Link to={'/upload/' + afterSlash(upload)}>{domToReact([element] as DOMNode[], options)}</Link>);
                }
            }
        }
    };


    // Page content is user-authored HTML: strip scripts, event handlers, javascript: URLs,
    // frames and forms before turning it into React elements.
    const safeContent = DOMPurify.sanitize(content, {
        FORBID_TAGS: ['style', 'form', 'input', 'button', 'select', 'textarea'],
    });

    return parse(safeContent, options);
}