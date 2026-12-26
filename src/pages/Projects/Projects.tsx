import Container from 'react-bootstrap/Container';
import Row from 'react-bootstrap/Row';
import Col from 'react-bootstrap/Col';
import { Link } from 'react-router-dom';
import styled from "styled-components";
import DevBlogList from '../../components/blog/DevBlogList';
import { getAllPosts } from '../../lib/blog';

const MatchaHighlight = styled.mark`
  background-color: #c0cfb2;
  a:hover {
    color: white !important;
    opacity: 90% !important;
  }
`;

const RowTopMargin = styled(Container)`
  margin-top: 12%;
  margin-bottom: 10%;
`;

const BackLink = styled(Link)`
  color: #465244;
  text-decoration: underline;
  text-decoration-color: #b0acba;
  text-underline-offset: 2px;
  font-size: 0.9rem;
  display: inline-block;
  margin-bottom: 1.25rem;

  &:hover {
    opacity: 0.6;
    color: #465244;
  }
`;

const ProjectLink = styled.a`
  text-decoration: underline;
  text-decoration-color: #b0acba;
  color: black;
  &:hover {
    opacity: 0.5;
  }
`;

const InternalProjectLink = styled(Link)`
  text-decoration: underline;
  text-decoration-color: #b0acba;
  color: black;
  &:hover {
    opacity: 0.5;
    color: black;
  }
`;

const SectionDivider = styled.hr`
  border: none;
  border-top: 1px solid #d9e4cf;
  margin: 2.5rem 0 2rem;
`;

const projects = [
  {
    name: "Personal Portfolio Website",
    link: "https://imashapereraa.github.io/",
    external: true,
  },
  {
    name: "2D Boids Simulation",
    link: "/boids",
    external: false,
  }
];

function CodingAdventures() {
  const devBlogPosts = getAllPosts();

  return (
    <Container fluid>
      <RowTopMargin>
        <Col md={{ span: 6, offset: 2 }}>
          <BackLink to="/">← Home</BackLink>
          <Row>
            <h4>Here are some of my <MatchaHighlight>coding adventures</MatchaHighlight>.</h4><br /><br />
            <p>{projects.map((project, idx) => (
              <span key={idx}>
                {project.external ? (
                  <ProjectLink href={project.link} target="_blank" rel="noopener noreferrer">
                    {project.name}
                  </ProjectLink>
                ) : (
                  <InternalProjectLink to={project.link}>
                    {project.name}
                  </InternalProjectLink>
                )}
                <br />
              </span>
            ))}
            </p>
          </Row>

          {devBlogPosts.length > 0 && (
            <>
              <SectionDivider />

              <div>
                <h5 style={{ marginBottom: '0.75rem' }}>
                  <MatchaHighlight>Dev log</MatchaHighlight>
                </h5>
                <DevBlogList posts={devBlogPosts} />
              </div>
            </>
          )}
        </Col>
      </RowTopMargin>
    </Container>
  );
}

export default CodingAdventures;